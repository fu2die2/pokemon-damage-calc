import crypto from "node:crypto";

const MARKER = "<!-- preview-env -->";
const WAIT_MS = 12 * 60 * 1000;
const INTERVAL_MS = 15 * 1000;

const token = process.env.GITHUB_TOKEN;
const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? "").split("/");
const prNumber = process.env.PR_NUMBER;
const sha = process.env.HEAD_SHA;
const branch = process.env.HEAD_BRANCH ?? "";
const headRepo = process.env.HEAD_REPO ?? "";

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Vercel の Git ブランチ URL。長い名前は公式と同じ切り詰め方にする。 */
export function branchPreviewUrl(project, team, branchName, { fork = false } = {}) {
  const prefix = fork ? "git-fork" : "git";
  const deploymentName = `${slugify(project)}-${prefix}-${slugify(branchName)}-${slugify(team)}`;
  if (deploymentName.length < 64) return `https://${deploymentName}.vercel.app`;
  const hash = crypto.createHash("sha256").update(`${prefix}-${branchName}${project}`).digest("hex").slice(0, 6);
  const suffix = `${hash}-${slugify(team)}`;
  const truncated = deploymentName.slice(0, 61 - suffix.length).replace(/-+$/, "");
  return `https://${truncated}-${suffix}.vercel.app`;
}

function parseVercelTarget(url) {
  const match = String(url ?? "").match(/^https:\/\/vercel\.com\/([^/]+)\/([^/]+)\/[^/?#]+/);
  if (!match) return null;
  return { team: match[1], project: match[2] };
}

function latestVercelStatuses(statuses) {
  const byContext = new Map();
  for (const status of statuses) {
    if (!String(status.context ?? "").startsWith("Vercel")) continue;
    const prev = byContext.get(status.context);
    if (!prev || String(status.created_at) > String(prev.created_at)) byContext.set(status.context, status);
  }
  return [...byContext.values()];
}

async function github(path, { method = "GET", body } = {}) {
  const response = await fetch(`https://api.github.com${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "pokemon-damage-calc-ci",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`${method} ${path} -> ${response.status} ${text.slice(0, 300)}`);
  }
  return response.json();
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function appLinksFromComments(comments) {
  const links = [];
  for (const comment of comments) {
    if (String(comment.body ?? "").includes(MARKER)) continue;
    const author = comment.user?.login ?? "";
    if (author !== "vercel[bot]" && !author.toLowerCase().includes("vercel")) continue;
    for (const match of String(comment.body).matchAll(/https:\/\/[a-z0-9.-]+\.vercel\.app\/?/gi)) {
      links.push(match[0].replace(/\/$/, ""));
    }
  }
  return [...new Set(links)];
}

function commentBody(projects) {
  const lines = projects.map((project) => {
    const open = project.appUrl ? `[${project.name} を開く](${project.appUrl})` : "プレビュー URL はまだありません";
    const detail = project.detailUrl ? `（[デプロイ詳細](${project.detailUrl})）` : "";
    const state = project.state === "success" ? "" : ` — ${project.state}`;
    return `- ${open}${detail}${state}`;
  });
  return [
    MARKER,
    "## 動作確認用プレビュー",
    "",
    "Vercel のプレビュー環境です。プレビュー用データベース（`PREVIEW_`）に接続します。",
    "",
    ...lines,
    "",
    "Vercel の認証画面が出た場合は、ログインするとアプリが開きます。",
  ].join("\n");
}

async function upsertComment(body) {
  const comments = await github(`/repos/${owner}/${repo}/issues/${prNumber}/comments?per_page=100`);
  const existing = comments.find((comment) => String(comment.body ?? "").includes(MARKER));
  if (existing) {
    await github(`/repos/${owner}/${repo}/issues/comments/${existing.id}`, { method: "PATCH", body: { body } });
    return;
  }
  await github(`/repos/${owner}/${repo}/issues/${prNumber}/comments`, { method: "POST", body: { body } });
}

async function main() {
  if (!token || !owner || !repo || !prNumber || !sha) {
    throw new Error("プルリクエストの情報が足りません");
  }
  const fork = Boolean(headRepo) && headRepo !== `${owner}/${repo}`;
  const deadline = Date.now() + WAIT_MS;
  let statuses = [];
  let appLinks = [];
  let settledAt = 0;

  while (Date.now() < deadline) {
    const listed = await github(`/repos/${owner}/${repo}/commits/${sha}/statuses?per_page=100`);
    statuses = latestVercelStatuses(listed);
    const comments = await github(`/repos/${owner}/${repo}/issues/${prNumber}/comments?per_page=100`);
    appLinks = appLinksFromComments(comments);
    const pending = statuses.some((status) => status.state === "pending");
    if (statuses.length > 0 && !pending) {
      if (!settledAt) settledAt = Date.now();
      if (appLinks.length > 0 || Date.now() - settledAt >= 60 * 1000) break;
    }
    await sleep(INTERVAL_MS);
  }

  const projects = statuses.map((status) => {
    const parsed = parseVercelTarget(status.target_url);
    const name = parsed?.project ?? status.context.replace(/^Vercel\s*[–-]\s*/, "");
    const constructed =
      parsed && status.state === "success" ? branchPreviewUrl(parsed.project, parsed.team, branch, { fork }) : "";
    return {
      name,
      state: status.state,
      detailUrl: status.target_url,
      appUrl: constructed,
    };
  });
  const unused = [...appLinks];
  for (const project of [...projects].sort((a, b) => b.name.length - a.name.length)) {
    const name = slugify(project.name);
    const index = unused.findIndex((link) => {
      const host = link.slice("https://".length);
      return host.startsWith(`${name}-`) || host.startsWith(`${name}.`);
    });
    if (index < 0) continue;
    project.appUrl = unused[index];
    unused.splice(index, 1);
  }

  const body =
    projects.length === 0
      ? [
          MARKER,
          "## 動作確認用プレビュー",
          "",
          "Vercel のプレビューデプロイが見つかりませんでした。リポジトリの Vercel 連携を確認してください。",
        ].join("\n")
      : commentBody(projects);

  await upsertComment(body);
  if (process.env.GITHUB_STEP_SUMMARY) {
    const { appendFileSync } = await import("node:fs");
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${body.replace(MARKER, "").trim()}\n`);
  }
}

const isDirectRun = process.argv[1] && process.argv[1].endsWith("preview-comment.mjs");
if (isDirectRun) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

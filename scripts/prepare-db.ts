import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { isPreviewDeploy, resolveDirectDatabaseUrl } from "../src/lib/db/url";

function loadDotEnv() {
  if (!existsSync(".env")) return;
  for (const line of readFileSync(".env", "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 1) continue;
    const key = trimmed.slice(0, eq);
    if (process.env[key]) continue;
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

async function main() {
  loadDotEnv();
  const url = resolveDirectDatabaseUrl();
  if (!url) {
    console.log(
      isPreviewDeploy()
        ? "PREVIEW_ の接続先がないため、スキーマ適用をスキップします"
        : "DATABASE_URL がないため、スキーマ適用をスキップします",
    );
    return;
  }
  const host = (() => {
    try {
      return new URL(url).host;
    } catch {
      return "";
    }
  })();
  console.log(isPreviewDeploy() ? `プレビュー用データベースへスキーマを適用します (${host})` : `データベースへスキーマを適用します (${host})`);
  process.env.DATABASE_URL = url;

  execSync("npx prisma db push --skip-generate", { stdio: "inherit", env: process.env });

  const prisma = new PrismaClient({ datasources: { db: { url } } });
  try {
    const count = await prisma.pokemon.count();
    if (count === 0) {
      console.log("図鑑が空なので初期データを投入します");
      execSync("npx tsx prisma/seed.ts", { stdio: "inherit", env: process.env });
      return;
    }
    execSync("npx tsx scripts/sync-pokemon.ts", { stdio: "inherit", env: process.env });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

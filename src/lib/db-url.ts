/** プレビューデプロイは PREVIEW_ のデータベースだけを使う。 */
const PREVIEW_PREFIX = "PREVIEW_";

export function isPreviewDeploy() {
  return process.env.VERCEL_ENV === "preview";
}

/** Vercel Storage は接頭辞付きの DATABASE_URL になることがある。プレビュー用の変数は本番から読まない。 */
export function envExactOrPrefixed(name: string) {
  if (isPreviewDeploy()) return process.env[`${PREVIEW_PREFIX}${name}`] ?? "";
  const exact = process.env[name];
  if (exact) return exact;
  const suffix = `_${name}`;
  for (const [key, value] of Object.entries(process.env)) {
    if (!value || key.startsWith(PREVIEW_PREFIX)) continue;
    if (key.endsWith(suffix)) return value;
  }
  return "";
}

function asPostgresUrl(raw: string) {
  const value = raw.trim();
  if (!/^(postgres|postgresql):\/\//i.test(value)) return "";
  if (/sslmode=/i.test(value)) return value;
  if (/localhost|127\.0\.0\.1/i.test(value)) return value;
  return `${value}${value.includes("?") ? "&" : "?"}sslmode=require`;
}

function firstPostgresUrl(names: string[]) {
  for (const name of names) {
    const url = asPostgresUrl(envExactOrPrefixed(name));
    if (url) return url;
  }
  return "";
}

function withServerlessPool(url: string) {
  if (!url || /localhost|127\.0\.0\.1/i.test(url)) return url;
  const extras: string[] = [];
  if (!/[?&]connection_limit=/.test(url)) extras.push("connection_limit=1");
  if (!/[?&]pool_timeout=/.test(url)) extras.push("pool_timeout=10");
  if (!/[?&]connect_timeout=/.test(url)) extras.push("connect_timeout=10");
  if (extras.length === 0) return url;
  return `${url}${url.includes("?") ? "&" : "?"}${extras.join("&")}`;
}

export function resolveDatabaseUrl() {
  return withServerlessPool(
    firstPostgresUrl(["DATABASE_URL_POOLED", "DATABASE_URL", "POSTGRES_URL", "POSTGRES_PRISMA_URL", "PRISMA_DATABASE_URL"]),
  );
}

/** マイグレーション用。プールを経由しない接続を優先する。 */
export function resolveDirectDatabaseUrl() {
  return withServerlessPool(
    firstPostgresUrl([
      "POSTGRES_URL_NON_POOLING",
      "DATABASE_URL_UNPOOLED",
      "DIRECT_URL",
      "DATABASE_URL",
      "POSTGRES_URL",
      "POSTGRES_PRISMA_URL",
      "PRISMA_DATABASE_URL",
    ]),
  );
}

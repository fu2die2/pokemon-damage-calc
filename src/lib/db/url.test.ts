import { afterEach, describe, expect, it } from "vitest";
import { resolveDatabaseUrl, resolveDirectDatabaseUrl } from "@/lib/db/url";

const KEYS = [
  "VERCEL_ENV",
  "DATABASE_URL",
  "PREVIEW_DATABASE_URL",
  "POSTGRES_URL_NON_POOLING",
  "PREVIEW_POSTGRES_URL_NON_POOLING",
  "DATABASE_URL_UNPOOLED",
  "PREVIEW_DATABASE_URL_UNPOOLED",
];

const previous = new Map<string, string | undefined>();

afterEach(() => {
  for (const key of KEYS) {
    const value = previous.get(key);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  previous.clear();
});

function useEnv(env: Record<string, string | undefined>) {
  for (const key of KEYS) {
    if (!previous.has(key)) previous.set(key, process.env[key]);
    delete process.env[key];
  }
  for (const [key, value] of Object.entries(env)) {
    if (value !== undefined) process.env[key] = value;
  }
}

describe("データベースの接続先", () => {
  it("プレビューは PREVIEW_ だけを見て、本番のURLは使わない", () => {
    useEnv({
      VERCEL_ENV: "preview",
      DATABASE_URL: "postgresql://prod.example/prod",
      PREVIEW_DATABASE_URL: "postgresql://preview.example/preview",
    });
    expect(resolveDatabaseUrl()).toContain("preview.example");
    expect(resolveDatabaseUrl()).not.toContain("prod.example");
  });

  it("本番は PREVIEW_ を読まない", () => {
    useEnv({
      VERCEL_ENV: "production",
      DATABASE_URL: "postgresql://prod.example/prod",
      PREVIEW_DATABASE_URL: "postgresql://preview.example/preview",
    });
    expect(resolveDatabaseUrl()).toContain("prod.example");
    expect(resolveDatabaseUrl()).not.toContain("preview.example");
  });

  it("手元のlocalhostにはsslやプール設定を足さない", () => {
    useEnv({ DATABASE_URL: "postgresql://johndoe@localhost:5432/pokemon_damage" });
    expect(resolveDatabaseUrl()).toBe("postgresql://johndoe@localhost:5432/pokemon_damage");
  });

  it("スキーマ適用はプールしない接続を優先する", () => {
    useEnv({
      VERCEL_ENV: "preview",
      PREVIEW_DATABASE_URL: "postgresql://preview.example/pooled",
      PREVIEW_POSTGRES_URL_NON_POOLING: "postgresql://preview.example/direct",
    });
    expect(resolveDirectDatabaseUrl()).toContain("preview.example/direct");
  });
});

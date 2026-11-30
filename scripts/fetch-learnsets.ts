/**
 * Champions ポケモンの技マシン／レベルアップ技を PokeAPI から取り、
 * 計算用カタログに載っている日本語名だけ learnset として保存する。
 */
import { readFileSync, writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

type Row = {
  slug: string;
  learnset?: string[];
  [key: string]: unknown;
};

type PokeMoves = {
  moves: Array<{ move: { name: string } }>;
};

function baseSlug(slug: string) {
  return slug.replace(/-mega(?:-[xyz])?$/i, "");
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return (await res.json()) as T;
}

async function mapPool<T, R>(items: readonly T[], limit: number, fn: (item: T) => Promise<R>) {
  const out: R[] = [];
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i;
      i += 1;
      out[idx] = await fn(items[idx]);
    }
  }
  await Promise.all(Array.from({ length: limit }, () => worker()));
  return out;
}

async function main() {
  const prisma = new PrismaClient();
  const catalogMoves = await prisma.move.findMany();
  const slugToJa = new Map(catalogMoves.map((m) => [m.slug, m.nameJa]));

  const path = "src/data/champions-pokemon.json";
  const rows = JSON.parse(readFileSync(path, "utf8")) as Row[];
  const cache = new Map<string, string[]>();

  async function slugsFor(apiName: string): Promise<string[]> {
    const cached = cache.get(apiName);
    if (cached) return cached;
    try {
      const poke = await getJson<PokeMoves>(`https://pokeapi.co/api/v2/pokemon/${apiName}`);
      const names = poke.moves.map((m) => m.move.name);
      cache.set(apiName, names);
      return names;
    } catch {
      cache.set(apiName, []);
      return [];
    }
  }

  await mapPool(rows, 8, async (row) => {
    let apiSlugs = await slugsFor(row.slug);
    const base = baseSlug(row.slug);
    // メガは PokeAPI の技が欠けやすいので、進化前の技も合成する
    if (base !== row.slug) {
      const baseSlugs = await slugsFor(base);
      apiSlugs = [...new Set([...apiSlugs, ...baseSlugs])];
    }
    const ja = apiSlugs.map((s) => slugToJa.get(s)).filter((n): n is string => Boolean(n));
    row.learnset = [...new Set(ja)];
    process.stdout.write(`${row.slug} ${row.learnset.length}\n`);
    return row;
  });

  writeFileSync(path, `${JSON.stringify(rows, null, 2)}\n`);

  for (const row of rows) {
    await prisma.pokemon.update({
      where: { slug: row.slug },
      data: { learnset: row.learnset ?? [] },
    });
  }

  await prisma.$disconnect();
  console.log(`updated learnsets for ${rows.length} pokemon`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

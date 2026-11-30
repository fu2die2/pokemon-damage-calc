/**
 * ポケモン徹底攻略のチャンピオンズ技一覧 + PokeAPI の覚える技を突き合わせ、
 * 図鑑・パーティの技データを公式に近い内容に直す。
 */
import { readFileSync, writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

type ChampMove = {
  slug: string;
  nameJa: string;
  aliases: string[];
  type: string;
  category: "physical" | "special" | "status";
  power: number;
  accuracy: number;
};

type PokeRow = {
  slug: string;
  learnset?: string[];
  [key: string]: unknown;
};

type PokeApiMove = {
  name: string;
  names: Array<{ name: string; language: { name: string } }>;
};

type PokeApiPokemon = {
  moves: Array<{ move: { name: string } }>;
};

const CATEGORY: Record<string, ChampMove["category"]> = {
  物理: "physical",
  特殊: "special",
  変化: "status",
};

const ALIASES: Record<string, string[]> = {
  つららおとし: ["つららばり"],
  はたきおとす: ["はたき"],
  ムーンフォース: ["ムンフォ"],
  シャドーボール: ["シャドボ"],
  "10まんボルト": ["十万ボルト", "10万ボルト"],
  かえんほうしゃ: ["火炎放射"],
  じしん: ["地震"],
  りゅうせいぐん: ["流星群"],
  サイコキネシス: ["サイコ"],
  インファイト: ["インファ"],
  DDラリアット: ["ラリアット"],
  とんぼがえり: ["とんぼ"],
  ヘドロばくだん: ["ヘドバク"],
  ボルトチェンジ: ["ボルチェン"],
};

function normalizeJa(text: string) {
  return text.normalize("NFKC").replace(/\s+/g, "");
}

function parseNum(raw: string) {
  const n = Number(raw.trim());
  return Number.isFinite(n) ? n : 0;
}

function parseYakkunMoves(md: string): ChampMove[] {
  const rows: ChampMove[] = [];
  const seen = new Set<string>();
  const re =
    /^\| ([^|]+?) \| (ノーマル|ほのお|みず|でんき|くさ|こおり|かくとう|どく|じめん|ひこう|エスパー|むし|いわ|ゴースト|ドラゴン|あく|はがね|フェアリー) \| (物理|特殊|変化) \| ([^|]+?) \| ([^|]+?) \|/gm;
  for (const match of md.matchAll(re)) {
    const nameJa = match[1].trim();
    if (nameJa === "名前" || seen.has(nameJa)) continue;
    seen.add(nameJa);
    rows.push({
      slug: nameJa,
      nameJa,
      aliases: ALIASES[nameJa] ?? [],
      type: match[2],
      category: CATEGORY[match[3]] ?? "status",
      power: parseNum(match[4]),
      accuracy: parseNum(match[5]),
    });
  }
  return rows;
}

function jaMoveName(move: PokeApiMove) {
  return (
    move.names.find((n) => n.language.name === "ja")?.name
    || move.names.find((n) => n.language.name === "ja-Hrkt")?.name
    || ""
  );
}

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
  const md = readFileSync("src/data/yakkun-champions-moves.md", "utf8");
  const champMoves = parseYakkunMoves(md);
  const champByNorm = new Map(champMoves.map((m) => [normalizeJa(m.nameJa), m.nameJa]));
  console.log(`yakkun champions moves: ${champMoves.length}`);

  const pokePath = "src/data/champions-pokemon.json";
  const pokemon = JSON.parse(readFileSync(pokePath, "utf8")) as PokeRow[];

  const moveCache = new Map<string, string>();
  async function jaForSlug(slug: string) {
    const cached = moveCache.get(slug);
    if (cached !== undefined) return cached;
    try {
      const move = await getJson<PokeApiMove>(`https://pokeapi.co/api/v2/move/${slug}`);
      const ja = jaMoveName(move);
      moveCache.set(slug, ja);
      return ja;
    } catch {
      moveCache.set(slug, "");
      return "";
    }
  }

  const pokeMoveCache = new Map<string, string[]>();
  async function apiMoveSlugs(apiName: string) {
    const cached = pokeMoveCache.get(apiName);
    if (cached) return cached;
    try {
      const poke = await getJson<PokeApiPokemon>(`https://pokeapi.co/api/v2/pokemon/${apiName}`);
      const names = poke.moves.map((m) => m.move.name);
      pokeMoveCache.set(apiName, names);
      return names;
    } catch {
      pokeMoveCache.set(apiName, []);
      return [];
    }
  }

  const uniqueSlugs = new Set<string>();
  for (const row of pokemon) {
    let slugs = await apiMoveSlugs(row.slug);
    if (slugs.length === 0 && row.slug !== baseSlug(row.slug)) {
      slugs = await apiMoveSlugs(baseSlug(row.slug));
    }
    slugs.forEach((s) => uniqueSlugs.add(s));
  }
  console.log(`unique pokeapi move slugs: ${uniqueSlugs.size}`);
  await mapPool([...uniqueSlugs], 10, jaForSlug);

  const slugByJa = new Map<string, string>();
  for (const [slug, ja] of moveCache) {
    const canon = champByNorm.get(normalizeJa(ja));
    if (canon && !slugByJa.has(canon)) slugByJa.set(canon, slug);
  }
  for (const move of champMoves) {
    const en = slugByJa.get(move.nameJa);
    if (en) move.slug = en;
  }

  for (const row of pokemon) {
    let slugs = pokeMoveCache.get(row.slug) ?? [];
    if (slugs.length === 0) slugs = pokeMoveCache.get(baseSlug(row.slug)) ?? [];
    const ja = slugs
      .map((s) => champByNorm.get(normalizeJa(moveCache.get(s) ?? "")) ?? "")
      .filter(Boolean);
    row.learnset = [...new Set(ja)];
    process.stdout.write(`${row.slug} ${row.learnset.length}\n`);
  }

  writeFileSync(pokePath, `${JSON.stringify(pokemon, null, 2)}\n`);
  writeFileSync("src/data/champions-moves.json", `${JSON.stringify(champMoves, null, 2)}\n`);

  const prisma = new PrismaClient();
  await prisma.move.deleteMany();
  for (const row of champMoves) {
    await prisma.move.create({ data: row });
  }
  for (const row of pokemon) {
    await prisma.pokemon.update({
      where: { slug: row.slug },
      data: { learnset: row.learnset ?? [] },
    });
  }
  await prisma.$disconnect();
  console.log(`saved ${champMoves.length} moves, ${pokemon.length} learnsets`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

/**
 * Pokémon Champions 参戦ポケモンを PokeAPI から取得し、
 * 公式イラスト URL（official-artwork）付きで JSON に保存する。
 */
import { writeFileSync } from "node:fs";
import { CHAMPIONS_SLUGS } from "../src/data/champions-slugs";
import { championsDisplayName } from "../src/lib/pokemon/form-name";

const TYPE_JA: Record<string, string> = {
  normal: "ノーマル",
  fire: "ほのお",
  water: "みず",
  electric: "でんき",
  grass: "くさ",
  ice: "こおり",
  fighting: "かくとう",
  poison: "どく",
  ground: "じめん",
  flying: "ひこう",
  psychic: "エスパー",
  bug: "むし",
  rock: "いわ",
  ghost: "ゴースト",
  dragon: "ドラゴン",
  dark: "あく",
  steel: "はがね",
  fairy: "フェアリー",
};

type PokeJson = {
  id: number;
  name: string;
  stats: Array<{ base_stat: number; stat: { name: string } }>;
  types: Array<{ type: { name: string } }>;
  abilities: Array<{ ability: { name: string } }>;
  sprites: {
    other?: {
      "official-artwork"?: { front_default?: string | null };
    };
  };
  species: { url: string };
};

type SpeciesJson = {
  names: Array<{ name: string; language: { name: string } }>;
};

type AbilityJson = {
  names: Array<{ name: string; language: { name: string } }>;
};

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return (await res.json()) as T;
}

function jaName(names: Array<{ name: string; language: { name: string } }>) {
  return names.find((n) => n.language.name === "ja")?.name
    ?? names.find((n) => n.language.name === "ja-Hrkt")?.name
    ?? "";
}

function padDex(id: number) {
  return String(Math.min(id, 1025)).padStart(3, "0");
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
  const abilityCache = new Map<string, string>();
  const rows: Array<Record<string, unknown>> = [];
  const failed: string[] = [];

  async function abilityJa(key: string) {
    const cached = abilityCache.get(key);
    if (cached) return cached;
    const ability = await getJson<AbilityJson>(`https://pokeapi.co/api/v2/ability/${key}`);
    const ja = jaName(ability.names) || key;
    abilityCache.set(key, ja);
    return ja;
  }

  await mapPool([...CHAMPIONS_SLUGS], 6, async (slug) => {
    try {
      const poke = await getJson<PokeJson>(`https://pokeapi.co/api/v2/pokemon/${slug}`);
      const species = await getJson<SpeciesJson>(poke.species.url);
      const speciesJa = jaName(species.names) || slug;
      const nameJa = championsDisplayName(slug, speciesJa);
      const abilities: string[] = [];
      for (const entry of poke.abilities) {
        const ja = await abilityJa(entry.ability.name);
        if (ja && !abilities.includes(ja)) abilities.push(ja);
      }
      const stat = (key: string) => poke.stats.find((s) => s.stat.name === key)?.base_stat ?? 0;
      const official = poke.sprites.other?.["official-artwork"]?.front_default;
      const imageUrl =
        official
        || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${poke.id}.png`;
      const pokemonComUrl = `https://assets.pokemon.com/assets/cms2/img/pokedex/full/${padDex(poke.id)}.png`;

      rows.push({
        slug,
        dexNo: poke.id,
        nameJa,
        nameEn: slug,
        aliases: [
          speciesJa,
          nameJa,
          speciesJa.replace(/[ァ-ン]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60)),
        ].filter((v, i, arr) => arr.indexOf(v) === i),
        types: poke.types.map((t) => TYPE_JA[t.type.name] ?? t.type.name),
        hp: stat("hp"),
        atk: stat("attack"),
        def: stat("defense"),
        spa: stat("special-attack"),
        spd: stat("special-defense"),
        spe: stat("speed"),
        abilities,
        imageUrl,
        pokemonComUrl,
      });
      process.stdout.write(`ok ${slug} ${nameJa}\n`);
    } catch (error) {
      failed.push(slug);
      process.stdout.write(`fail ${slug} ${error instanceof Error ? error.message : error}\n`);
    }
  });

  writeFileSync("src/data/champions-pokemon.json", `${JSON.stringify(rows, null, 2)}\n`);
  console.log(`wrote ${rows.length} pokemon, failed ${failed.length}`, failed);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

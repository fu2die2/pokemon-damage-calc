import { hira } from "@/lib/voice/kana";

export type Poke = {
  slug: string;
  dexNo: number;
  nameJa: string;
  types: string[];
  abilities: string[];
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
  aliases: string[];
  learnset: string[];
  imageUrl: string;
  pokemonComUrl: string;
};

export type Ability = { nameJa: string; effectJa: string };

export type Move = {
  nameJa: string;
  type: string;
  category: string;
  power: number;
  accuracy: number;
  effectJa: string;
  hitsMin: number;
  hitsMax: number;
};

export const STATS = [
  { key: "hp", label: "HP", short: "H", color: "#ef445c" },
  { key: "atk", label: "こうげき", short: "A", color: "#f47a16" },
  { key: "def", label: "ぼうぎょ", short: "B", color: "#e2a30d" },
  { key: "spa", label: "とくこう", short: "C", color: "#3b82f6" },
  { key: "spd", label: "とくぼう", short: "D", color: "#14967a" },
  { key: "spe", label: "すばやさ", short: "S", color: "#c73bd6" },
] as const;

export const FORM_SUFFIXES = [
  "-mega-x",
  "-mega-y",
  "-mega-z",
  "-mega",
  "-paldea-combat-breed",
  "-paldea-blaze-breed",
  "-paldea-aqua-breed",
  "-green-plumage",
  "-blue-plumage",
  "-yellow-plumage",
  "-white-plumage",
  "-low-key",
  "-alola",
  "-hisui",
  "-galar",
  "-midday",
  "-midnight",
  "-dusk",
  "-heat",
  "-wash",
  "-frost",
  "-fan",
  "-mow",
  "-amped",
  "-male",
  "-female",
  "-hero",
  "-zero",
  "-eternal",
  "-blade",
  "-shield",
  "-battle-bond",
  "-curly",
  "-droopy",
  "-stretchy",
];

export const CATEGORIES = [
  { id: "all", label: "すべて" },
  { id: "physical", label: "物理" },
  { id: "special", label: "特殊" },
  { id: "status", label: "変化" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export function categoryLabel(category: string) {
  if (category === "physical") return "物理";
  if (category === "special") return "特殊";
  if (category === "status") return "変化";
  return "—";
}

export function categoryRank(category: string) {
  if (category === "physical") return 0;
  if (category === "special") return 1;
  if (category === "status") return 2;
  return 9;
}

export function dexLabel(dexNo: number) {
  if (dexNo >= 1 && dexNo <= 1025) return `No.${String(dexNo).padStart(3, "0")}`;
  return "";
}

export function familyKey(slug: string) {
  const rest = slug.replace(/-mega(?:-[xyz])?$/, "");
  const suffix = FORM_SUFFIXES.find((item) => !item.startsWith("-mega") && rest.endsWith(item));
  return suffix ? rest.slice(0, -suffix.length) : rest;
}

export function formRank(poke: Poke, family: string) {
  if (poke.slug === family) return 0;
  if (poke.slug.endsWith("-mega-x")) return 40;
  if (poke.slug.endsWith("-mega-y")) return 41;
  if (poke.slug.endsWith("-mega-z")) return 42;
  if (poke.slug.endsWith("-mega")) return 39;
  if (poke.dexNo >= 1 && poke.dexNo <= 1025) return 10;
  return 20;
}

export function formLabel(poke: Poke, family: string) {
  const paren = poke.nameJa.match(/（(.+)）$/)?.[1];
  if (poke.slug.endsWith("-mega-x")) return "メガX";
  if (poke.slug.endsWith("-mega-y")) return "メガY";
  if (poke.slug.endsWith("-mega-z")) return "メガZ";
  if (poke.slug.endsWith("-mega")) return paren ? `メガ（${paren}）` : "メガ";
  if (poke.slug === family) return "通常";
  if (paren) return paren;
  if (family === "rotom") return poke.nameJa.replace(/ロトム$/, "");
  return poke.nameJa;
}

export function barWidth(value: number) {
  if (value <= 0) return 0;
  return Math.min(100, Math.max(10, Math.round((value / 180) * 100)));
}

export function bestMatch(rows: Poke[], query: string) {
  if (!query || rows.length === 0) return rows[0];
  return rows.find((poke) => hira(poke.nameJa) === query) ?? rows.find((poke) => hira(poke.nameJa).startsWith(query)) ?? rows[0];
}

export function powerText(move: Move | undefined) {
  if (!move || move.category === "status" || move.power <= 0) return "—";
  return String(move.power);
}

export function accuracyText(move: Move | undefined) {
  if (!move) return "—";
  if (move.accuracy <= 0) return "必中";
  return String(move.accuracy);
}

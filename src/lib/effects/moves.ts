import effects from "@/data/move-effects.json";
import weights from "@/data/pokemon-weights.json";
import type { StatKey } from "@/lib/battle/types";

export type PowerRule =
  | "lastrespects"
  | "ragefist"
  | "heavyslam"
  | "lowkick"
  | "electroball"
  | "gyroball"
  | "storedpower"
  | "acrobatics"
  | "weatherball"
  | "terrainpulse"
  | "risingvoltage"
  | "psyblade"
  | "hydrosteam"
  | "expandingforce"
  | "mistyexplosion"
  | "eruption"
  | "flail"
  | "crushgrip"
  | "hardpress"
  | "tripleaxel"
  | "triplekick"
  | "knockoff"
  | "facade"
  | "brine"
  | "venoshock"
  | "hex"
  | "solarhalf"
  | "collision"
  | "payback"
  | "revenge"
  | "boltbeak"
  | "punishment"
  | "watershuriken"
  | "superfang"
  | "level"
  | "fixed40"
  | "fixed20"
  | "endeavor"
  | "finalgambit"
  | "steelroller"
  | "lashout"
  | string
  | null;

export type MoveEffect = {
  contact: boolean;
  punch: boolean;
  pulse: boolean;
  sound: boolean;
  bite: boolean;
  slicing: boolean;
  wind: boolean;
  bullet: boolean;
  recoil: boolean;
  offensiveStat: StatKey | null;
  defensiveStat: StatKey | null;
  offensivePokemon: "target" | null;
  hitsMin: number;
  hitsMax: number;
  powerRule: PowerRule;
  category: string;
  type: string;
  power: number;
};

const FILE = effects as Record<string, MoveEffect>;
let TABLE: Record<string, MoveEffect> = { ...FILE };
const WEIGHTS = weights as Record<string, number | null>;

const EMPTY: MoveEffect = {
  contact: false,
  punch: false,
  pulse: false,
  sound: false,
  bite: false,
  slicing: false,
  wind: false,
  bullet: false,
  recoil: false,
  offensiveStat: null,
  defensiveStat: null,
  offensivePokemon: null,
  hitsMin: 1,
  hitsMax: 1,
  powerRule: null,
  category: "physical",
  type: "ノーマル",
  power: 0,
};

export function getMoveEffect(nameJa: string): MoveEffect {
  return TABLE[nameJa] ?? EMPTY;
}

type MoveEffectSource = {
  nameJa: string;
  contact?: boolean | null;
  punch?: boolean | null;
  pulse?: boolean | null;
  sound?: boolean | null;
  bite?: boolean | null;
  slicing?: boolean | null;
  wind?: boolean | null;
  bullet?: boolean | null;
  recoil?: boolean | null;
  offensiveStat?: string | null;
  defensiveStat?: string | null;
  offensivePokemon?: string | null;
  hitsMin?: number | null;
  hitsMax?: number | null;
  powerRule?: string | null;
  category?: string | null;
  type?: string | null;
  power?: number | null;
};

export function overlayMoveEffects(rows: MoveEffectSource[]) {
  const next = { ...TABLE };
  for (const row of rows) {
    const prev = next[row.nameJa] ?? { ...EMPTY, type: "ノーマル", category: "physical", power: 0 };
    next[row.nameJa] = {
      ...prev,
      contact: row.contact ?? prev.contact,
      punch: row.punch ?? prev.punch,
      pulse: row.pulse ?? prev.pulse,
      sound: row.sound ?? prev.sound,
      bite: row.bite ?? prev.bite,
      slicing: row.slicing ?? prev.slicing,
      wind: row.wind ?? prev.wind,
      bullet: row.bullet ?? prev.bullet,
      recoil: row.recoil ?? prev.recoil,
      offensiveStat: (row.offensiveStat || prev.offensiveStat) as MoveEffect["offensiveStat"],
      defensiveStat: (row.defensiveStat || prev.defensiveStat) as MoveEffect["defensiveStat"],
      offensivePokemon: (row.offensivePokemon || prev.offensivePokemon) as MoveEffect["offensivePokemon"],
      hitsMin: row.hitsMin || prev.hitsMin,
      hitsMax: row.hitsMax || prev.hitsMax,
      powerRule: (row.powerRule || prev.powerRule) as MoveEffect["powerRule"],
      category: row.category ?? prev.category,
      type: row.type ?? prev.type,
      power: row.power ?? prev.power,
    };
  }
  TABLE = next;
}

export function getMoveFlags(nameJa: string) {
  return getMoveEffect(nameJa);
}

export function isTypeChangeAbility(ability?: string) {
  return ability === "へんげんじざい" || ability === "リベロ";
}

export function pokemonWeightKg(nameJa: string) {
  return WEIGHTS[nameJa] ?? 40;
}

export function isVariablePower(nameJa: string) {
  const e = getMoveEffect(nameJa);
  return Boolean(e.powerRule) || e.hitsMax > 1 || e.power > 0;
}

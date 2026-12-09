import type { FieldState } from "@/lib/battle/field";
import type { StatKey, Stats } from "@/lib/battle/types";

export type PokemonOption = {
  id?: string;
  slug?: string;
  nameJa: string;
  dexNo?: number;
  learnset?: string[];
  abilities?: string[];
  aliases?: string[];
  imageUrl?: string;
  pokemonComUrl?: string;
  hp?: number;
  atk?: number;
  def?: number;
  spa?: number;
  spd?: number;
  spe?: number;
};

export type MoveOption = { nameJa: string; category?: string; power?: number; type?: string; effectJa?: string; offensiveStat?: string };

export type PartyPick = {
  slot: number;
  nameJa: string;
  dexNo?: number;
  imageUrl?: string;
  pokemonComUrl?: string;
  ability: string;
  item: string;
  nature: string;
  moves: string[];
  points: Stats;
};

export type SpreadOption = {
  nameJa: string;
  description: string;
  natureHint: string;
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
};

export type ItemOption = { nameJa: string; usage?: number };

export const STATS: StatKey[] = ["hp", "atk", "def", "spa", "spd", "spe"];

export const EMPTY_POINTS: Stats = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

export const ZERO_STAGES: Stats = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

export const CALC_FILL_KEY = "calc-fill";

export type CalcFill = {
  attacker?: string;
  defender?: string;
  move?: string;
  attackerPoints: Stats;
  defenderPoints: Stats;
  attackerNature: string;
  defenderNature: string;
  attackerItem: string;
  defenderItem: string;
  attackerAbility?: string;
  defenderAbility?: string;
  attackerStages?: Stats;
  defenderStages?: Stats;
  field?: FieldState;
};

export type Line = {
  label?: string;
  result: { min: number; max: number; minPercent: number; maxPercent: number; ko: string; rolls?: number[] };
};

export type CalcPayload = {
  attacker: string;
  defender: string;
  move: string;
  spread: string;
  attackerSpread?: string;
  item?: string;
  ability?: string;
  defenderAbility?: string;
  defenderItem?: string;
  attackerNature?: string;
  defenderNature?: string;
  moveType?: string;
  typeMult?: number;
  attackerStats?: Record<StatKey, number>;
  defenderStats?: Record<StatKey, number>;
  lines?: Line[];
  result?: Line["result"];
  error?: string;
};

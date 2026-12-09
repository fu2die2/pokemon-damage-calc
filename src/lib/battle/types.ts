export const STAT_KEYS = ["hp", "atk", "def", "spa", "spd", "spe"] as const;
export type StatKey = (typeof STAT_KEYS)[number];

export type PokemonType =
  | "ノーマル"
  | "ほのお"
  | "みず"
  | "でんき"
  | "くさ"
  | "こおり"
  | "かくとう"
  | "どく"
  | "じめん"
  | "ひこう"
  | "エスパー"
  | "むし"
  | "いわ"
  | "ゴースト"
  | "ドラゴン"
  | "あく"
  | "はがね"
  | "フェアリー";

export type MoveCategory = "physical" | "special" | "status";

export type Stats = Record<StatKey, number>;

export type BattlePokemon = {
  name: string;
  types: string[];
  base: Stats;
  evs: Stats;
  ivs: Stats;
  nature: string;
  item?: string;
  ability?: string;
  teraType?: string;
  level?: number;
  stages?: Stats;
};

export type BattleMove = {
  name: string;
  type: string;
  category: MoveCategory;
  power: number;
};

export type DamageResult = {
  min: number;
  max: number;
  minPercent: number;
  maxPercent: number;
  ko: string;
  rolls: number[];
};

import type { FieldState } from "@/lib/field";

export const PREVIEW_SPREAD_ORDER = ["無振り", "H振り", "HB特化", "HD特化"] as const;
export type PreviewSpreadLabel = (typeof PREVIEW_SPREAD_ORDER)[number];

export type CompactResult = {
  min: number;
  max: number;
  minPercent: number;
  maxPercent: number;
  ko: string;
};

export type PokeFace = {
  nameJa: string;
  types: string[];
  dexNo: number;
  imageUrl: string;
  pokemonComUrl: string;
};

export type MoveSpreadLine = {
  label?: string;
  bySpread: Record<PreviewSpreadLabel, CompactResult>;
};

export type MoveSpreadRow = {
  name: string;
  type: string;
  baseType?: string;
  category?: string;
  powerRule?: string | null;
  hitsMax?: number;
  fieldPatch?: Partial<FieldState>;
  typeMult: number;
  lines: MoveSpreadLine[];
};

export type AttackerBlock = PokeFace & {
  item: string;
  ability: string;
  moves: MoveSpreadRow[];
};

export type DefenderBlock = PokeFace & {
  ability: string;
  abilities: string[];
  attackers: AttackerBlock[];
};

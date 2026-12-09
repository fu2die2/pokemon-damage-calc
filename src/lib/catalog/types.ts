import type { PublicPokemon } from "@/lib/pokemon/sprite";

export type CatalogMove = {
  nameJa: string;
  type: string;
  category: string;
  power: number;
  accuracy: number;
  effectJa: string;
  hitsMin: number;
  hitsMax: number;
  offensiveStat: string;
};

export type CatalogItem = { nameJa: string; aliases: string[] };

export type CatalogNature = { nameJa: string };

export type CatalogAbility = { nameJa: string; effectJa: string };

/** 単発計算・パーティ・図鑑で共有する図鑑データ。 */
export type Catalog = {
  pokemon: PublicPokemon[];
  moves: CatalogMove[];
  items: CatalogItem[];
  natures: CatalogNature[];
  abilities: CatalogAbility[];
};

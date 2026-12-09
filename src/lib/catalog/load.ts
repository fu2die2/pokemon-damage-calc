import descriptions from "@/data/move-descriptions.json";
import { getAbilityEffect } from "@/lib/effects/abilities";
import { prisma } from "@/lib/db/client";
import { toPublicPokemon } from "@/lib/pokemon/sprite";
import type { Catalog } from "@/lib/catalog/types";

const MOVE_TEXT = descriptions as Record<string, string>;

/** 画面をまたいで使い回す図鑑を、必要な項目だけ組み立てる。 */
export async function loadCatalog(): Promise<Catalog> {
  const [pokemon, abilities, moves, items, natures] = await Promise.all([
    prisma.pokemon.findMany({ orderBy: { nameJa: "asc" } }),
    prisma.ability.findMany({ select: { nameJa: true, effectJa: true } }),
    prisma.move.findMany({
      orderBy: { nameJa: "asc" },
      select: {
        nameJa: true,
        type: true,
        category: true,
        power: true,
        accuracy: true,
        effectJa: true,
        hitsMin: true,
        hitsMax: true,
        offensiveStat: true,
      },
    }),
    prisma.item.findMany({
      orderBy: { nameJa: "asc" },
      select: { nameJa: true, aliases: true },
    }),
    prisma.nature.findMany({
      orderBy: { nameJa: "asc" },
      select: { nameJa: true },
    }),
  ]);
  const saved = new Map(abilities.map((ability) => [ability.nameJa, ability.effectJa]));
  const names = new Set(pokemon.flatMap((poke) => poke.abilities));
  return {
    pokemon: pokemon.map(toPublicPokemon),
    abilities: [...names].map((nameJa) => ({
      nameJa,
      effectJa: saved.get(nameJa) || getAbilityEffect(nameJa).effectJa,
    })),
    moves: moves.map((move) => ({
      ...move,
      effectJa: MOVE_TEXT[move.nameJa] || move.effectJa,
    })),
    items,
    natures,
  };
}

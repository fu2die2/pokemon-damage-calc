import type { Metadata } from "next";
import { DexScreen } from "@/components/dex/DexScreen";
import descriptions from "@/data/move-descriptions.json";
import { getAbilityEffect } from "@/lib/effects/abilities";
import { prisma } from "@/lib/db/client";
import { toPublicPokemon } from "@/lib/pokemon/sprite";

const MOVE_TEXT = descriptions as Record<string, string>;

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "種族値・技図鑑",
  description: "ポケモンチャンピオンズ参戦ポケモンの種族値、特性、覚える技を調べられます。",
};

export default async function DexPage() {
  const [pokemon, abilities, moves] = await Promise.all([
    prisma.pokemon.findMany(),
    prisma.ability.findMany(),
    prisma.move.findMany({
      select: {
        nameJa: true,
        type: true,
        category: true,
        power: true,
        accuracy: true,
        effectJa: true,
        hitsMin: true,
        hitsMax: true,
      },
    }),
  ]);
  const saved = new Map(abilities.map((ability) => [ability.nameJa, ability.effectJa]));
  const names = new Set(pokemon.flatMap((poke) => poke.abilities));
  return (
    <DexScreen
      catalog={{
        pokemon: pokemon.map(toPublicPokemon),
        abilities: [...names].map((nameJa) => ({
          nameJa,
          effectJa: saved.get(nameJa) || getAbilityEffect(nameJa).effectJa,
        })),
        moves: moves.map((move) => ({
          ...move,
          effectJa: MOVE_TEXT[move.nameJa] || move.effectJa,
        })),
      }}
    />
  );
}

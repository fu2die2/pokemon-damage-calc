import type { Metadata } from "next";
import { CalcScreen } from "@/components/calc/CalcScreen";
import { prisma } from "@/lib/db/client";
import { toPublicPokemon } from "@/lib/pokemon/sprite";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ダメージ計算",
  description: "ポケモンチャンピオンズの単発ダメージ計算。能力ポイント、持ち物、特性、天候から確定数を出します。",
};

export default async function CalcPage() {
  const [pokemon, moves, spreads, items] = await Promise.all([
    prisma.pokemon.findMany({ orderBy: { nameJa: "asc" } }),
    prisma.move.findMany({ orderBy: { nameJa: "asc" } }),
    prisma.evSpread.findMany({ orderBy: { nameJa: "asc" } }),
    prisma.item.findMany({ orderBy: { nameJa: "asc" } }),
  ]);
  return <CalcScreen catalog={JSON.parse(JSON.stringify({ pokemon: pokemon.map(toPublicPokemon), moves, spreads, items }))} />;
}

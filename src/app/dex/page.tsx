import { DexScreen } from "@/components/DexScreen";
import { prisma } from "@/lib/prisma";
import { toPublicPokemon } from "@/lib/sprite";

export const dynamic = "force-dynamic";

export default async function DexPage() {
  const [pokemon, terms, moves] = await Promise.all([
    prisma.pokemon.findMany({ orderBy: { nameJa: "asc" } }),
    prisma.term.findMany({ orderBy: { term: "asc" } }),
    prisma.move.findMany({ orderBy: { nameJa: "asc" } }),
  ]);
  return <DexScreen catalog={JSON.parse(JSON.stringify({ pokemon: pokemon.map(toPublicPokemon), terms, moves }))} />;
}

import type { Metadata } from "next";
import { PartyScreen } from "@/components/party/PartyScreen";
import { prisma } from "@/lib/db/client";
import { toPublicPokemon } from "@/lib/pokemon/sprite";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "パーティ",
  description: "ポケモンチャンピオンズのパーティを登録し、能力ポイントと実数値を管理します。",
};

export default async function PartyPage() {
  const [pokemon, moves, items, natures, party] = await Promise.all([
    prisma.pokemon.findMany({ orderBy: { nameJa: "asc" } }),
    prisma.move.findMany({ orderBy: { nameJa: "asc" } }),
    prisma.item.findMany({ orderBy: { nameJa: "asc" } }),
    prisma.nature.findMany({ orderBy: { nameJa: "asc" } }),
    prisma.party.findFirst({
      include: { members: { include: { pokemon: true }, orderBy: { slot: "asc" } } },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const catalogPokemon = pokemon.map(toPublicPokemon);
  const partyJson = party
    ? {
        ...party,
        members: party.members.map((m) => ({
          ...m,
          pokemon: m.pokemon ? toPublicPokemon(m.pokemon) : undefined,
        })),
      }
    : null;

  return (
    <PartyScreen
      catalog={JSON.parse(JSON.stringify({ pokemon: catalogPokemon, moves, items, natures }))}
      party={JSON.parse(JSON.stringify(partyJson))}
    />
  );
}

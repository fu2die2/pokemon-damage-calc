import type { Metadata } from "next";
import { CalcScreen } from "@/components/calc/CalcScreen";
import { prisma } from "@/lib/db/client";
import { toPublicPokemon } from "@/lib/pokemon/sprite";
import { convertSpreadToAp } from "@/lib/stats/calc";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ダメージ計算",
  description: "ポケモンチャンピオンズの単発ダメージ計算。能力ポイント、持ち物、特性、天候から確定数を出します。",
};

export default async function CalcPage() {
  const [pokemon, moves, spreads, items, party] = await Promise.all([
    prisma.pokemon.findMany({ orderBy: { nameJa: "asc" } }),
    prisma.move.findMany({ orderBy: { nameJa: "asc" } }),
    prisma.evSpread.findMany({ orderBy: { nameJa: "asc" } }),
    prisma.item.findMany({ orderBy: { nameJa: "asc" } }),
    prisma.party.findFirst({
      include: { members: { include: { pokemon: true }, orderBy: { slot: "asc" } } },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const partyMembers = (party?.members ?? []).flatMap((member) => {
    if (!member.pokemon) return [];
    const poke = toPublicPokemon(member.pokemon);
    return [
      {
        slot: member.slot,
        nameJa: poke.nameJa,
        dexNo: poke.dexNo,
        imageUrl: poke.imageUrl,
        pokemonComUrl: poke.pokemonComUrl,
        ability: member.ability,
        item: member.item,
        nature: member.nature || "まじめ",
        moves: member.moves,
        points: convertSpreadToAp({
          hp: member.hpEv,
          atk: member.atkEv,
          def: member.defEv,
          spa: member.spaEv,
          spd: member.spdEv,
          spe: member.speEv,
        }),
      },
    ];
  });
  return (
    <CalcScreen
      catalog={JSON.parse(JSON.stringify({ pokemon: pokemon.map(toPublicPokemon), moves, spreads, items }))}
      party={JSON.parse(JSON.stringify(partyMembers))}
    />
  );
}

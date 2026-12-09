import { prisma } from "@/lib/db/client";
import { NextResponse } from "next/server";

export async function GET() {
  const [pokemon, moves, items, natures, spreads, terms] = await Promise.all([
    prisma.pokemon.findMany({ orderBy: { nameJa: "asc" } }),
    prisma.move.findMany({ orderBy: { nameJa: "asc" } }),
    prisma.item.findMany({ orderBy: { nameJa: "asc" } }),
    prisma.nature.findMany({ orderBy: { nameJa: "asc" } }),
    prisma.evSpread.findMany({ orderBy: { nameJa: "asc" } }),
    prisma.term.findMany({ orderBy: { term: "asc" } }),
  ]);
  return NextResponse.json({ pokemon, moves, items, natures, spreads, terms });
}

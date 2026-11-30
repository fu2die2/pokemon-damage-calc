import { parseField, parseMoveFields } from "@/lib/field";
import { getAbilityEffect } from "@/lib/ability-effects";
import { hydrateAbilitiesFromDb, hydrateMoveEffectsFromDb } from "@/lib/hydrate-moves";
import { findPokemonByName, matchPokemonNames, relatedMegas } from "@/lib/lookup";
import { buildPreview } from "@/lib/precalc";
import { prisma } from "@/lib/prisma";
import { toPublicPokemon } from "@/lib/sprite";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  await hydrateMoveEffectsFromDb();
  await hydrateAbilitiesFromDb();
  const body = (await request.json()) as {
    names?: string[];
    text?: string;
    field?: unknown;
    attackerIds?: string[];
    moveFields?: unknown;
    defenderAbilities?: unknown;
  };
  const party = await prisma.party.findFirst({
    include: { members: { include: { pokemon: true }, orderBy: { slot: "asc" } } },
  });
  if (!party || party.members.length === 0) {
    return NextResponse.json({ error: "パーティが未登録です" }, { status: 400 });
  }

  const names = body.names ?? [];
  const resolved = [];
  for (const name of names) {
    const poke = await findPokemonByName(name);
    if (poke) resolved.push(poke);
  }
  const fromText = body.text ? await matchPokemonNames(body.text) : [];
  const merged = [...resolved, ...fromText].filter((p, i, arr) => arr.findIndex((x) => x.id === p.id) === i);
  const catalog = await prisma.pokemon.findMany();
  const opponents = relatedMegas(merged, catalog);
  if (opponents.length === 0) {
    return NextResponse.json({ error: "相手ポケモンを認識できませんでした" }, { status: 400 });
  }

  const attackerIds = Array.isArray(body.attackerIds) ? body.attackerIds.filter((id) => typeof id === "string") : null;
  const attackers = attackerIds ? party.members.filter((m) => attackerIds.includes(m.id)) : party.members;
  if (attackers.length === 0) {
    return NextResponse.json({ error: "計算する自分のポケモンを選んでください" }, { status: 400 });
  }

  const [spreads, moves] = await Promise.all([prisma.evSpread.findMany(), prisma.move.findMany()]);
  const moveIndex = new Map(moves.map((m) => [m.nameJa, m]));
  const summary = buildPreview(
    attackers,
    opponents,
    spreads,
    moveIndex,
    parseField(body.field),
    parseMoveFields(body.moveFields),
    parseDefenderAbilities(body.defenderAbilities),
  );

  const publicOpponents = opponents.map(toPublicPokemon);
  const job = await prisma.previewJob.create({
    data: {
      imageNote: body.text ?? names.join("、"),
      opponents: publicOpponents,
      results: summary,
    },
  });

  return NextResponse.json({
    jobId: job.id,
    opponents: publicOpponents,
    summary,
  });
}

export async function GET() {
  const latest = await prisma.previewJob.findFirst({ orderBy: { createdAt: "desc" } });
  return NextResponse.json(latest);
}

function parseDefenderAbilities(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!key || key.length > 40 || typeof value !== "string" || value.length > 40) continue;
    if (value !== "" && !getAbilityEffect(value).rule) continue;
    out[key] = value;
  }
  return out;
}

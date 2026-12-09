import { parseField, parseMoveFields } from "@/lib/battle/field";
import { getAbilityEffect } from "@/lib/effects/abilities";
import { hydrateAbilitiesFromDb, hydrateMoveEffectsFromDb } from "@/lib/effects/hydrate";
import { findPokemonByName, matchPokemonNames, relatedMegas } from "@/lib/pokemon/lookup";
import { fetchBattleUsage, topAbilityJa } from "@/lib/usage/moves";
import { parseClientParty } from "@/lib/party/local";
import { buildIncomingPreview, buildPreview, type MemberWithPokemon } from "@/lib/preview/build";
import { prisma } from "@/lib/db/client";
import { toPublicPokemon } from "@/lib/pokemon/sprite";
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
    party?: unknown;
  };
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
  const clientParty = parseClientParty(body.party);
  let attackers: MemberWithPokemon[];
  if (clientParty) {
    const rows = await prisma.pokemon.findMany({ where: { id: { in: clientParty.map((member) => member.pokemonId) } } });
    const byId = new Map(rows.map((poke) => [poke.id, poke]));
    const chosen = attackerIds ? clientParty.filter((member) => attackerIds.includes(member.id)) : clientParty;
    attackers = chosen.flatMap((member) => {
      const poke = byId.get(member.pokemonId);
      if (!poke) return [];
      return [{
        id: member.id,
        partyId: "",
        slot: member.slot,
        pokemonId: poke.id,
        nickname: "",
        item: member.item,
        ability: member.ability,
        nature: member.nature,
        teraType: member.teraType,
        hpEv: member.hpEv,
        atkEv: member.atkEv,
        defEv: member.defEv,
        spaEv: member.spaEv,
        spdEv: member.spdEv,
        speEv: member.speEv,
        ivs: 31,
        moves: member.moves,
        pokemon: poke,
      }];
    });
  } else {
    const party = await prisma.party.findFirst({
      include: { members: { include: { pokemon: true }, orderBy: { slot: "asc" } } },
    });
    if (!party || party.members.length === 0) {
      return NextResponse.json({ error: "パーティが未登録です" }, { status: 400 });
    }
    attackers = attackerIds ? party.members.filter((member) => attackerIds.includes(member.id)) : party.members;
  }
  if (attackers.length === 0) {
    return NextResponse.json(
      { error: clientParty && clientParty.length === 0 ? "パーティが未登録です" : "計算する自分のポケモンを選んでください" },
      { status: 400 },
    );
  }

  const moves = await prisma.move.findMany();
  const moveIndex = new Map(moves.map((m) => [m.nameJa, m]));
  const field = parseField(body.field);
  const moveFields = parseMoveFields(body.moveFields);
  const defenderAbilities = parseDefenderAbilities(body.defenderAbilities);
  const usageEntries = await Promise.all(
    opponents.map(async (opp) => {
      const usage = await fetchBattleUsage(opp.slug);
      const ability = await topAbilityJa(opp.slug, opp.abilities, usage.abilities);
      return [opp.nameJa, usage.moves, ability] as const;
    }),
  );
  const usageByName = Object.fromEntries(usageEntries.map(([name, moves]) => [name, moves]));
  const usageAbilities = Object.fromEntries(usageEntries.map(([name, , ability]) => [name, ability]));
  const summary = buildPreview(attackers, opponents, moveIndex, field, moveFields, defenderAbilities);
  const incoming = buildIncomingPreview(
    attackers,
    opponents,
    moveIndex,
    usageByName,
    field,
    moveFields,
    defenderAbilities,
    usageAbilities,
  );

  const publicOpponents = opponents.map(toPublicPokemon);
  const job = await prisma.previewJob.create({
    data: {
      imageNote: body.text ?? names.join("、"),
      opponents: publicOpponents,
      results: { summary, incoming },
    },
  });

  return NextResponse.json({
    jobId: job.id,
    opponents: publicOpponents,
    summary,
    incoming,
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

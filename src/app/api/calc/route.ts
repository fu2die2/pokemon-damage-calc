import { calcDamageLines, resolveMoveType } from "@/lib/damage";
import { hydrateAbilitiesFromDb, hydrateMoveEffectsFromDb } from "@/lib/hydrate-moves";
import { calcAllStats } from "@/lib/stats";
import { parseField } from "@/lib/field";
import { findItemByName, findMoveByName, findPokemonByName, findSpreadByName } from "@/lib/lookup";
import { convertSpreadToAp, MAX_AP, MAX_IVS, ZERO_EVS } from "@/lib/stats";
import { STAT_KEYS, type Stats } from "@/lib/types";
import { typeEffectiveness } from "@/lib/type-chart";
import { prisma } from "@/lib/prisma";
import type { BattlePokemon } from "@/lib/types";
import { NextResponse } from "next/server";

function ownedAbility(requested: string | undefined, owned: string[], fallback: string) {
  if (requested && owned.includes(requested)) return requested;
  return fallback || owned[0] || "";
}

function parseStages(raw: unknown): Stats {
  const draft = { ...ZERO_EVS };
  if (!raw || typeof raw !== "object") return draft;
  const source = raw as Record<string, unknown>;
  for (const key of STAT_KEYS) {
    const value = Number(source[key]);
    draft[key] = Number.isFinite(value) ? Math.max(-6, Math.min(6, Math.round(value))) : 0;
  }
  return draft;
}

function parsePoints(raw: unknown): Stats | null {
  if (!raw || typeof raw !== "object") return null;
  const source = raw as Record<string, unknown>;
  if (!STAT_KEYS.some((key) => key in source)) return null;
  const draft = {} as Stats;
  for (const key of STAT_KEYS) {
    const value = Number(source[key]);
    draft[key] = Number.isFinite(value) ? Math.max(0, Math.min(MAX_AP, Math.round(value))) : 0;
  }
  return convertSpreadToAp(draft);
}

export async function POST(request: Request) {
  try {
  await hydrateMoveEffectsFromDb();
  await hydrateAbilitiesFromDb();
  const body = (await request.json()) as {
    attacker?: string;
    defender?: string;
    move?: string;
    spread?: string;
    attackerSpread?: string;
    attackerPoints?: unknown;
    defenderPoints?: unknown;
    item?: string;
    defenderItem?: string;
    attackerAbility?: string;
    defenderAbility?: string;
    attackerNature?: string;
    defenderNature?: string;
    attackerStages?: unknown;
    defenderStages?: unknown;
    fromParty?: boolean;
    field?: unknown;
  };

  const move = body.move ? await findMoveByName(body.move) : null;
  if (!move) {
    return NextResponse.json({ error: "技が見つかりません" }, { status: 400 });
  }

  const party = await prisma.party.findFirst({
    include: { members: { include: { pokemon: true } } },
  });
  const partyMember = body.attacker
    ? party?.members.find((m) => m.pokemon.nameJa === body.attacker)
    : null;

  const attackerPoke = partyMember?.pokemon ?? (body.attacker ? await findPokemonByName(body.attacker) : null);
  const defenderPoke = body.defender ? await findPokemonByName(body.defender) : null;
  if (!attackerPoke || !defenderPoke) {
    return NextResponse.json({ error: "ポケモンが見つかりません" }, { status: 400 });
  }

  const attackerPoints = parsePoints(body.attackerPoints);
  const defenderPoints = parsePoints(body.defenderPoints);
  const spread = defenderPoints ? null : body.spread ? await findSpreadByName(body.spread) : await findSpreadByName("無振り");
  const attackerSpread = attackerPoints ? null : body.attackerSpread ? await findSpreadByName(body.attackerSpread) : null;
  const member = !attackerPoints && !body.attackerSpread && partyMember ? partyMember : null;
  const item = body.item ? await findItemByName(body.item) : null;
  const defenderHeld = body.defenderItem ? await findItemByName(body.defenderItem) : null;
  const base = {
    hp: attackerPoke.hp,
    atk: attackerPoke.atk,
    def: attackerPoke.def,
    spa: attackerPoke.spa,
    spd: attackerPoke.spd,
    spe: attackerPoke.spe,
  };
  const attacker: BattlePokemon = member
    ? {
        name: attackerPoke.nameJa,
        types: attackerPoke.types,
        base,
        evs: {
          hp: member.hpEv,
          atk: member.atkEv,
          def: member.defEv,
          spa: member.spaEv,
          spd: member.spdEv,
          spe: member.speEv,
        },
        ivs: MAX_IVS,
        nature: member.nature,
        item: item?.nameJa ?? member.item,
        ability: ownedAbility(body.attackerAbility, attackerPoke.abilities, member.ability || attackerPoke.abilities[0] || ""),
        teraType: member.teraType || undefined,
        stages: parseStages(body.attackerStages),
      }
    : {
        name: attackerPoke.nameJa,
        types: attackerPoke.types,
        base,
        evs: attackerPoints ?? (attackerSpread ? convertSpreadToAp(attackerSpread) : { ...ZERO_EVS }),
        ivs: MAX_IVS,
        nature: body.attackerNature || attackerSpread?.natureHint || "まじめ",
        item: item?.nameJa,
        ability: ownedAbility(body.attackerAbility, attackerPoke.abilities, attackerPoke.abilities[0] || ""),
        stages: parseStages(body.attackerStages),
      };

  const defender: BattlePokemon = {
    name: defenderPoke.nameJa,
    types: defenderPoke.types,
    base: { hp: defenderPoke.hp, atk: defenderPoke.atk, def: defenderPoke.def, spa: defenderPoke.spa, spd: defenderPoke.spd, spe: defenderPoke.spe },
    evs: defenderPoints ?? (spread ? convertSpreadToAp(spread) : ZERO_EVS),
    ivs: MAX_IVS,
    nature: body.defenderNature || spread?.natureHint || "まじめ",
    ability: ownedAbility(body.defenderAbility, defenderPoke.abilities, defenderPoke.abilities[0] || ""),
    item: defenderHeld?.nameJa,
    stages: parseStages(body.defenderStages),
  };

  const battleMove = {
    name: move.nameJa,
    type: move.type,
    category: move.category as "physical" | "special" | "status",
    power: move.power,
  };
  const field = parseField(body.field);
  const lines = calcDamageLines(attacker, defender, battleMove, field);
  const result = lines[lines.length - 1]?.result;
  const resolvedType = resolveMoveType(battleMove, attacker, field);
  const aStats = calcAllStats(attacker.base, attacker.ivs, attacker.evs, attacker.nature, 50);
  const dStats = calcAllStats(defender.base, defender.ivs, defender.evs, defender.nature, 50);

  return NextResponse.json({
    attacker: attackerPoke.nameJa,
    defender: defenderPoke.nameJa,
    move: move.nameJa,
    spread: spread?.nameJa ?? "無振り",
    item: attacker.item,
    ability: attacker.ability,
    defenderAbility: defender.ability,
    defenderItem: defender.item ?? "",
    attackerNature: attacker.nature,
    defenderNature: defender.nature,
    attackerSpread: body.attackerSpread || (member ? "パーティ" : "無振り"),
    typeMult: typeEffectiveness(resolvedType, defenderPoke.types),
    moveType: resolvedType,
    attackerStats: aStats,
    defenderStats: dStats,
    result,
    lines: lines.map((line) => ({
      label: line.label,
      result: {
        min: line.result.min,
        max: line.result.max,
        minPercent: line.result.minPercent,
        maxPercent: line.result.maxPercent,
        ko: line.result.ko,
        rolls: line.result.rolls,
      },
    })),
  });
  } catch (error) {
    const message = error instanceof Error ? error.message : "計算に失敗しました";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

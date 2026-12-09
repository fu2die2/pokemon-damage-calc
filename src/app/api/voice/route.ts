import { damageItemNames } from "@/lib/effects/items";
import { findSpokenSpreads, natureAfterShortcut, pointsAfterShortcut } from "@/lib/stats/shortcuts";
import { prisma } from "@/lib/db/client";
import { ABILITY_ALIASES, explicitSide, isSituationMove, ITEM_ALIASES, parseSpokenSituation } from "@/lib/voice/spoken";
import { ensureVoiceFold, foldVoice } from "@/lib/voice/fold";
import { NATURE_NAMES, ZERO_EVS } from "@/lib/stats/calc";
import type { Stats } from "@/lib/battle/types";
import { NextResponse } from "next/server";

type Hit = { index: number; canonical: string; length: number };

/** 長い名前を先に取る。同じ長さなら正式名を別名より先にして、カイリューがメガに吸われないようにする。 */
function locate(haystack: string, dictionary: Array<{ canonical: string; aliases: string[] }>): Hit[] {
  const text = foldVoice(haystack);
  const terms = dictionary.flatMap((entry) =>
    [entry.canonical, ...entry.aliases]
      .filter((alias): alias is string => Boolean(alias))
      .map((alias) => ({ alias: foldVoice(alias), canonical: entry.canonical, exact: alias === entry.canonical })),
  );
  terms.sort((a, b) => b.alias.length - a.alias.length || Number(b.exact) - Number(a.exact));
  const found: Hit[] = [];
  for (const term of terms) {
    if (!term.alias) continue;
    let from = 0;
    while (from < text.length) {
      const index = text.indexOf(term.alias, from);
      if (index < 0) break;
      const overlap = found.some((hit) => index < hit.index + hit.length && index + term.alias.length > hit.index);
      if (!overlap) found.push({ index, canonical: term.canonical, length: term.alias.length });
      from = index + term.alias.length;
    }
  }
  found.sort((a, b) => a.index - b.index);
  return found;
}

function nestedIn(hit: { index: number; length: number }, others: { index: number; length: number }[]) {
  return others.some((other) => other.length > hit.length && hit.index >= other.index && hit.index + hit.length <= other.index + other.length);
}

function distance(index: number, hit: { index: number; length: number }) {
  if (index < hit.index) return hit.index - index;
  if (index >= hit.index + hit.length) return index - (hit.index + hit.length);
  return 0;
}

export async function POST(request: Request) {
  const body = (await request.json()) as { text?: string };
  if (!body.text) {
    return NextResponse.json({ error: "テキストが空です" }, { status: 400 });
  }
  await ensureVoiceFold();
  const text = body.text;
  const [pokemon, moves, items, abilities] = await Promise.all([
    prisma.pokemon.findMany(),
    prisma.move.findMany(),
    prisma.item.findMany(),
    prisma.ability.findMany(),
  ]);

  const pokeHits = locate(
    text,
    pokemon.map((p) => ({ canonical: p.nameJa, aliases: p.aliases })),
  );
  const moveHits = locate(
    text,
    moves.map((m) => ({ canonical: m.nameJa, aliases: m.aliases })),
  );
  const extraItems = new Map(ITEM_ALIASES.map((entry) => [entry.canonical, entry.aliases]));
  const itemHits = locate(
    text,
    items.map((item) => ({
      canonical: item.nameJa,
      aliases: [...item.aliases, ...(extraItems.get(item.nameJa) ?? [])],
    })),
  );
  const abilityNames = new Set<string>([
    ...abilities.map((ability) => ability.nameJa),
    ...pokemon.flatMap((mon) => mon.abilities),
  ]);
  const extraAbilities = new Map(ABILITY_ALIASES.map((entry) => [entry.canonical, entry.aliases]));
  const abilityHits = locate(
    text,
    [...abilityNames].map((name) => ({ canonical: name, aliases: extraAbilities.get(name) ?? [] })),
  );
  const natureHits = locate(
    text,
    NATURE_NAMES.map((name) => ({ canonical: name, aliases: [] })),
  );
  const spreadHits = findSpokenSpreads(text);
  const heldItems = itemHits.filter((hit) => !nestedIn(hit, [...pokeHits, ...moveHits]));
  const spokenAbilities = abilityHits.filter((hit) => !nestedIn(hit, [...pokeHits, ...moveHits, ...heldItems]));

  const unique = [...new Set(pokeHits.map((hit) => hit.canonical))];
  const attackingMoves = moveHits.filter((hit) => {
    const category = moves.find((move) => move.nameJa === hit.canonical)?.category;
    return category === "physical" || category === "special";
  });
  const move = (attackingMoves[0] ?? moveHits[0])?.canonical;
  const spoken = foldVoice(text);
  const mentions = (words: string[]) => words.some((word) => spoken.includes(foldVoice(word)));
  let action: "calc" | "preview" | "party" | "unknown" = "unknown";
  if (mentions(["選出", "プレビュー", "スクショ"]) || (unique.length >= 3 && !move)) action = "preview";
  else if (mentions(["パーティ"])) action = "party";
  else if (move && unique.length >= 2) action = "calc";
  else if (mentions(["ダメージ", "計算", "確定", "乱数", "火力"])) action = "calc";

  const attackerHit = pokeHits[0];
  const defenderHit = pokeHits[1];
  function sideOf(index: number): "attacker" | "defender" {
    if (!attackerHit || !defenderHit) return "attacker";
    return distance(index, attackerHit) <= distance(index, defenderHit) ? "attacker" : "defender";
  }

  let attackerPoints: Stats = { ...ZERO_EVS };
  let defenderPoints: Stats = { ...ZERO_EVS };
  let attackerNature = "まじめ";
  let defenderNature = "まじめ";
  for (const hit of spreadHits) {
    if (sideOf(hit.index) === "attacker") {
      attackerPoints = pointsAfterShortcut(attackerPoints, hit.shortcut);
      attackerNature = natureAfterShortcut(hit.shortcut);
    } else {
      defenderPoints = pointsAfterShortcut(defenderPoints, hit.shortcut);
      defenderNature = natureAfterShortcut(hit.shortcut);
    }
  }
  for (const hit of natureHits) {
    if (sideOf(hit.index) === "attacker") attackerNature = hit.canonical;
    else defenderNature = hit.canonical;
  }

  const attackItems = damageItemNames("attack");
  const defenseItems = damageItemNames("defense");
  let attackerItem = "";
  let defenderItem = "";
  for (const hit of heldItems) {
    const named = explicitSide(text, hit.index);
    const offensive = attackItems.has(hit.canonical);
    const defensive = defenseItems.has(hit.canonical);
    const side = named ?? (offensive && !defensive ? "attacker" : defensive && !offensive ? "defender" : sideOf(hit.index));
    if (side === "attacker") attackerItem = hit.canonical;
    else defenderItem = hit.canonical;
  }

  const attackerPoke = pokemon.find((mon) => mon.nameJa === unique[0]);
  const defenderPoke = pokemon.find((mon) => mon.nameJa === unique[1]);
  let attackerAbility = "";
  let defenderAbility = "";
  for (const hit of spokenAbilities) {
    const side = explicitSide(text, hit.index) ?? sideOf(hit.index);
    const owner = side === "attacker" ? attackerPoke : defenderPoke;
    if (!owner?.abilities.includes(hit.canonical)) continue;
    if (side === "attacker") attackerAbility = hit.canonical;
    else defenderAbility = hit.canonical;
  }

  const situation = parseSpokenSituation(text, [
    ...pokeHits,
    ...heldItems,
    ...spokenAbilities.filter((hit) => !isSituationMove(hit.canonical)),
    ...natureHits,
    ...spreadHits,
    ...moveHits.filter((hit) => !isSituationMove(hit.canonical)),
  ], sideOf);

  return NextResponse.json({
    raw: body.text,
    attacker: unique[0],
    defender: unique[1],
    move,
    spread: spreadHits[0]?.shortcut.label,
    item: heldItems[0]?.canonical,
    opponents: unique,
    action,
    fill: {
      attacker: unique[0] ?? "",
      defender: unique[1] ?? "",
      move: move ?? "",
      attackerPoints,
      defenderPoints,
      attackerNature,
      defenderNature,
      attackerItem,
      defenderItem,
      attackerAbility,
      defenderAbility,
      attackerStages: situation.attackerStages,
      defenderStages: situation.defenderStages,
      field: situation.field,
    },
  });
}

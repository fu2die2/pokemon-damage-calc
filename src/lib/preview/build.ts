import { calcDamageLines, resolveMoveType, spreadToStats } from "@/lib/damage";
import { DEFAULT_FIELD, type FieldState } from "@/lib/battle/field";
import { getMoveEffect } from "@/lib/effects/moves";
import {
  PREVIEW_SPREAD_ORDER,
  type CompactResult,
  type DefenderBlock,
  type PokeFace,
  type PreviewSpreadLabel,
} from "@/lib/preview/types";
import { ATTACK_SHORTCUTS, BODY_PRESS_SHORTCUTS, DEFENSE_SHORTCUTS, HB_TOKKA, HD_TOKKA, shortcutSpread } from "@/lib/stats/shortcuts";
import { MAX_IVS, ZERO_EVS, convertSpreadToAp } from "@/lib/stats/calc";
import { typeEffectiveness } from "@/lib/battle/type-chart";
import type { BattleMove, BattlePokemon, DamageResult } from "@/lib/battle/types";
import type { Move, PartyMember, Pokemon } from "@prisma/client";

export type MemberWithPokemon = PartyMember & { pokemon: Pokemon };
export { PREVIEW_SPREAD_ORDER, type CompactResult, type DefenderBlock, type PokeFace, type PreviewSpreadLabel };

const PREVIEW_DEFENDER_SHORTCUTS: { label: PreviewSpreadLabel; shortcut: (typeof DEFENSE_SHORTCUTS)[number] }[] = [
  { label: "無振り", shortcut: DEFENSE_SHORTCUTS.find((shortcut) => shortcut.label === "無振り")! },
  { label: "H振り", shortcut: DEFENSE_SHORTCUTS.find((shortcut) => shortcut.label === "H振り")! },
  { label: "HB特化", shortcut: HB_TOKKA },
  { label: "HD特化", shortcut: HD_TOKKA },
];

function compact(result: DamageResult): CompactResult {
  return {
    min: result.min,
    max: result.max,
    minPercent: result.minPercent,
    maxPercent: result.maxPercent,
    ko: result.ko,
  };
}

function face(pokemon: Pokemon): PokeFace {
  return {
    nameJa: pokemon.nameJa,
    types: pokemon.types,
    dexNo: pokemon.dexNo,
    imageUrl: pokemon.imageUrl,
    pokemonComUrl: pokemon.pokemonComUrl,
  };
}

/** 単発計算の防御ショートカットを、ポイント0から押したときと同じ振りにする。 */
export function resolvePreviewSpreads() {
  return PREVIEW_DEFENDER_SHORTCUTS.map(({ label, shortcut }) => ({
    label,
    ...shortcutSpread(shortcut),
  }));
}

export function toAttacker(member: MemberWithPokemon): BattlePokemon {
  return {
    name: member.pokemon.nameJa,
    types: member.pokemon.types,
    base: {
      hp: member.pokemon.hp,
      atk: member.pokemon.atk,
      def: member.pokemon.def,
      spa: member.pokemon.spa,
      spd: member.pokemon.spd,
      spe: member.pokemon.spe,
    },
    evs: convertSpreadToAp({
      hp: member.hpEv,
      atk: member.atkEv,
      def: member.defEv,
      spa: member.spaEv,
      spd: member.spdEv,
      spe: member.speEv,
    }),
    ivs: MAX_IVS,
    nature: member.nature || "まじめ",
    item: member.item,
    ability: member.ability || member.pokemon.abilities[0],
    teraType: member.teraType || undefined,
    stages: { ...ZERO_EVS },
    level: 50,
  };
}

export function toDefender(
  pokemon: Pokemon,
  spread: { hp: number; atk: number; def: number; spa: number; spd: number; spe: number; natureHint: string },
  ability = pokemon.abilities[0] ?? "",
): BattlePokemon {
  return {
    name: pokemon.nameJa,
    types: pokemon.types,
    base: {
      hp: pokemon.hp,
      atk: pokemon.atk,
      def: pokemon.def,
      spa: pokemon.spa,
      spd: pokemon.spd,
      spe: pokemon.spe,
    },
    evs: spreadToStats(spread),
    ivs: MAX_IVS,
    nature: spread.natureHint || "まじめ",
    ability,
    stages: { ...ZERO_EVS },
    level: 50,
  };
}

export function toMove(move: Move): BattleMove {
  return {
    name: move.nameJa,
    type: move.type,
    category: move.category as BattleMove["category"],
    power: move.power,
  };
}

export function buildPreview(
  party: MemberWithPokemon[],
  opponents: Pokemon[],
  moveIndex: Map<string, Move>,
  field: FieldState = DEFAULT_FIELD,
  moveFields: Record<string, Partial<FieldState>> = {},
  defenderAbilities: Record<string, string> = {},
): DefenderBlock[] {
  const previewSpreads = resolvePreviewSpreads();
  return opponents.map((opp) => {
    const requested = defenderAbilities[opp.nameJa];
    const ability =
      requested === undefined || (requested !== "" && !opp.abilities.includes(requested))
        ? (opp.abilities[0] ?? "")
        : requested;
    return {
    ...face(opp),
    ability,
    abilities: opp.abilities,
    attackers: party.map((member) => {
      const attacker = toAttacker(member);
      const moves = member.moves
        .map((name) => moveIndex.get(name))
        .filter((m): m is Move => {
          if (!m || m.category === "status") return false;
          return m.power > 0 || Boolean(getMoveEffect(m.nameJa).powerRule);
        });
      return {
        ...face(member.pokemon),
        item: member.item,
        ability: member.ability || member.pokemon.abilities[0],
        moves: moves.map((move) => {
          const battleMove = toMove(move);
          const fx = getMoveEffect(move.nameJa);
          const patch = moveFields[`${member.pokemon.nameJa}::${move.nameJa}`] ?? {};
          const moveField = { ...field, ...patch };
          const resolvedType = resolveMoveType(battleMove, attacker, moveField);
          const typeMult = typeEffectiveness(resolvedType, opp.types);
          const lines = calcDamageLines(attacker, toDefender(opp, previewSpreads[0], ability), battleMove, moveField).map((line) => ({
            label: line.label,
            bySpread: {} as Record<PreviewSpreadLabel, CompactResult>,
          }));
          for (const spread of previewSpreads) {
            const hits = calcDamageLines(attacker, toDefender(opp, spread, ability), battleMove, moveField);
            hits.forEach((hit, i) => {
              lines[i].bySpread[spread.label] = compact(hit.result);
            });
          }
          return {
            name: move.nameJa,
            type: resolvedType,
            baseType: move.type,
            category: move.category,
            powerRule: fx.powerRule,
            hitsMax: fx.hitsMax,
            ...(Object.keys(patch).length > 0 ? { fieldPatch: patch } : {}),
            typeMult,
            lines,
          };
        }),
      };
    }),
  };
  });
}

const TOP_INCOMING_MOVES = 5;

function offenseShortcut(label: "無振り" | "A特化" | "B特化" | "C特化") {
  if (label === "B特化") return BODY_PRESS_SHORTCUTS.find((shortcut) => shortcut.label === "B特化")!;
  return ATTACK_SHORTCUTS.find((shortcut) => shortcut.label === label) ?? ATTACK_SHORTCUTS.find((shortcut) => shortcut.label === "無振り")!;
}

function offenseSpread(label: "無振り" | "A特化" | "B特化" | "C特化") {
  return shortcutSpread(offenseShortcut(label));
}

function incomingSpread(category: string, offensiveStat?: string | null) {
  if (offensiveStat === "def") return "B特化" as const;
  if (category === "physical") return "A特化" as const;
  return "C特化" as const;
}

function topAttackingMoves(pokemon: Pokemon, moveIndex: Map<string, Move>, usage: Record<string, number>) {
  const names = pokemon.learnset ?? [];
  const attacking = names
    .map((name) => moveIndex.get(name))
    .filter((move): move is Move => {
      if (!move || move.category === "status") return false;
      return move.power > 0 || Boolean(getMoveEffect(move.nameJa).powerRule);
    });
  return [...attacking]
    .sort((a, b) => {
      const byUsage = (usage[b.nameJa] ?? -1) - (usage[a.nameJa] ?? -1);
      if (byUsage !== 0) return byUsage;
      return names.indexOf(a.nameJa) - names.indexOf(b.nameJa);
    })
    .slice(0, TOP_INCOMING_MOVES);
}

/** 相手が自分の登録ステータスを攻撃する。技は使用率上位5つの攻撃技。振りは無振りと、物理ならA特化、特殊ならC特化、ボディプレスならB特化。特性は採用率1位。 */
export function buildIncomingPreview(
  party: MemberWithPokemon[],
  opponents: Pokemon[],
  moveIndex: Map<string, Move>,
  usageByName: Record<string, Record<string, number>>,
  field: FieldState = DEFAULT_FIELD,
  moveFields: Record<string, Partial<FieldState>> = {},
  defenderAbilities: Record<string, string> = {},
  usageAbilities: Record<string, string> = {},
): DefenderBlock[] {
  return opponents.map((opp) => {
    const requested = defenderAbilities[opp.nameJa];
    const usageDefault = usageAbilities[opp.nameJa];
    const ability =
      requested === ""
        ? ""
        : requested && opp.abilities.includes(requested)
          ? requested
          : usageDefault && opp.abilities.includes(usageDefault)
            ? usageDefault
            : (opp.abilities[0] ?? "");
    const usage = usageByName[opp.nameJa] ?? {};
    const moves = topAttackingMoves(opp, moveIndex, usage);
    return {
      ...face(opp),
      ability,
      abilities: opp.abilities,
      attackers: party.map((member) => {
        const defender = toAttacker(member);
        return {
          ...face(member.pokemon),
          item: member.item,
          ability: member.ability || member.pokemon.abilities[0] || "",
          moves: moves.map((move) => {
            const battleMove = toMove(move);
            const fx = getMoveEffect(move.nameJa);
            const labels = ["無振り", incomingSpread(move.category, fx.offensiveStat)] as const;
            const patch = moveFields[`${opp.nameJa}::${move.nameJa}`] ?? {};
            const moveField = { ...field, ...patch };
            const plain = toDefender(opp, offenseSpread("無振り"), ability);
            const resolvedType = resolveMoveType(battleMove, plain, moveField);
            const typeMult = typeEffectiveness(resolvedType, member.pokemon.types);
            const lines = calcDamageLines(plain, defender, battleMove, moveField).map((line) => ({
              label: line.label,
              bySpread: {} as Record<string, CompactResult>,
            }));
            for (const label of labels) {
              const attacker = toDefender(opp, offenseSpread(label), ability);
              const hits = calcDamageLines(attacker, defender, battleMove, moveField);
              hits.forEach((hit, i) => {
                if (lines[i]) lines[i].bySpread[label] = compact(hit.result);
              });
            }
            const rate = usage[move.nameJa];
            return {
              name: move.nameJa,
              type: resolvedType,
              baseType: move.type,
              category: move.category,
              powerRule: fx.powerRule,
              hitsMax: fx.hitsMax,
              ...(Object.keys(patch).length > 0 ? { fieldPatch: patch } : {}),
              ...(typeof rate === "number" ? { usage: rate } : {}),
              typeMult,
              lines,
            };
          }),
        };
      }),
    };
  });
}

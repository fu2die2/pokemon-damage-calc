import { calcDamageLines, resolveMoveType, spreadToStats } from "@/lib/damage";
import { DEFAULT_FIELD, type FieldState } from "@/lib/field";
import { getMoveEffect } from "@/lib/move-effects";
import {
  PREVIEW_SPREAD_ORDER,
  type CompactResult,
  type DefenderBlock,
  type PokeFace,
  type PreviewSpreadLabel,
} from "@/lib/preview-types";
import { MAX_IVS } from "@/lib/stats";
import { typeEffectiveness } from "@/lib/type-chart";
import type { BattleMove, BattlePokemon, DamageResult } from "@/lib/types";
import type { EvSpread, Move, PartyMember, Pokemon } from "@prisma/client";

export type MemberWithPokemon = PartyMember & { pokemon: Pokemon };
export { PREVIEW_SPREAD_ORDER, type CompactResult, type DefenderBlock, type PokeFace, type PreviewSpreadLabel };

const SPREAD_ALIASES: Record<PreviewSpreadLabel, string[]> = {
  無振り: ["無振り"],
  H振り: ["H32", "H振り", "H252"],
  HB特化: ["HB特化"],
  HD特化: ["HD特化"],
};

const SPREAD_FALLBACK: Record<PreviewSpreadLabel, { hp: number; atk: number; def: number; spa: number; spd: number; spe: number; natureHint: string }> = {
  無振り: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0, natureHint: "まじめ" },
  H振り: { hp: 32, atk: 0, def: 0, spa: 0, spd: 0, spe: 0, natureHint: "まじめ" },
  HB特化: { hp: 32, atk: 0, def: 32, spa: 0, spd: 2, spe: 0, natureHint: "わんぱく" },
  HD特化: { hp: 32, atk: 0, def: 2, spa: 0, spd: 32, spe: 0, natureHint: "しんちょう" },
};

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

export function resolvePreviewSpreads(spreads: EvSpread[]) {
  return PREVIEW_SPREAD_ORDER.map((label) => {
    const found = SPREAD_ALIASES[label].map((name) => spreads.find((s) => s.nameJa === name)).find(Boolean);
    const fb = SPREAD_FALLBACK[label];
    return {
      label,
      hp: found?.hp ?? fb.hp,
      atk: found?.atk ?? fb.atk,
      def: found?.def ?? fb.def,
      spa: found?.spa ?? fb.spa,
      spd: found?.spd ?? fb.spd,
      spe: found?.spe ?? fb.spe,
      natureHint: found?.natureHint || fb.natureHint,
    };
  });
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
    evs: {
      hp: member.hpEv,
      atk: member.atkEv,
      def: member.defEv,
      spa: member.spaEv,
      spd: member.spdEv,
      spe: member.speEv,
    },
    ivs: { ...MAX_IVS, atk: member.ivs, def: member.ivs, spa: member.ivs, spd: member.ivs, spe: member.ivs, hp: member.ivs },
    nature: member.nature,
    item: member.item,
    ability: member.ability || member.pokemon.abilities[0],
    teraType: member.teraType || undefined,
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
  spreads: EvSpread[],
  moveIndex: Map<string, Move>,
  field: FieldState = DEFAULT_FIELD,
  moveFields: Record<string, Partial<FieldState>> = {},
  defenderAbilities: Record<string, string> = {},
): DefenderBlock[] {
  const previewSpreads = resolvePreviewSpreads(spreads);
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

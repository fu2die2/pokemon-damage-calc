import { getAbilityEffect } from "@/lib/effects/abilities";
import type { FieldState, Weather } from "@/lib/battle/field";
import { getMoveEffect, isTypeChangeAbility } from "@/lib/effects/moves";
import type { BattleMove, BattlePokemon } from "@/lib/battle/types";
import type { StabMode } from "@/lib/damage/types";
import { Q } from "@/lib/damage/quant";

const PINCH_TYPE: Record<string, string> = {
  もうか: "ほのお",
  げきりゅう: "みず",
  しんりょく: "くさ",
  むしのしらせ: "むし",
};

export const SKIN_TYPE: Record<string, string> = {
  スカイスキン: "ひこう",
  フェアリースキン: "フェアリー",
  フリーズスキン: "こおり",
  ドラゴンスキン: "ドラゴン",
};

export const SKIN_EXEMPT = new Set([
  "わるあがき",
  "ウェザーボール",
  "めざめるパワー",
  "さばきのつぶて",
  "テクノバスター",
  "マルチアタック",
  "テラバースト",
  "だいちのはどう",
]);

export const SCREEN_BREAK = new Set(["かわらわり", "サイコファング", "レイジングブル"]);

export function usesUserAttack(move: BattleMove) {
  const fx = getMoveEffect(move.name);
  return move.category === "physical" && fx.offensivePokemon !== "target" && (!fx.offensiveStat || fx.offensiveStat === "atk");
}

export function usesUserSpa(move: BattleMove) {
  const fx = getMoveEffect(move.name);
  return move.category === "special" && fx.offensivePokemon !== "target" && (!fx.offensiveStat || fx.offensiveStat === "spa");
}

export function isContact(move: BattleMove, attacker: BattlePokemon) {
  const flags = getMoveEffect(move.name);
  if (attacker.item === "パンチグローブ" && flags.punch) return false;
  return flags.contact;
}

export function isGrounded(poke: BattlePokemon, field: FieldState) {
  if (poke.item === "くろいてっきゅう") return true;
  if (poke.types.includes("ひこう")) return false;
  if (poke.ability === "ふゆう") return false;
  if (poke.item === "ふうせん") return false;
  return true;
}

function weatherType(weather: Weather): string | null {
  if (weather === "sun") return "ほのお";
  if (weather === "rain") return "みず";
  if (weather === "sand") return "いわ";
  if (weather === "snow") return "こおり";
  return null;
}

export function terrainType(terrain: FieldState["terrain"]): string | null {
  if (terrain === "electric") return "でんき";
  if (terrain === "grassy") return "くさ";
  if (terrain === "psychic") return "エスパー";
  if (terrain === "misty") return "フェアリー";
  return null;
}

export function attackingWeather(attacker: BattlePokemon, field: FieldState): Weather {
  if (attacker.ability === "メガソーラー") return "sun";
  return field.weather;
}

export function resolveMoveType(move: BattleMove, attacker: BattlePokemon, field: FieldState) {
  const fx = getMoveEffect(move.name);
  const rule = fx.powerRule;
  if (rule === "weatherball") {
    return weatherType(attackingWeather(attacker, field)) ?? move.type;
  }
  if (rule === "terrainpulse" && isGrounded(attacker, field) && field.terrain !== "none") {
    return terrainType(field.terrain) ?? move.type;
  }
  if (rule === "revelationdance") return attacker.types[0] ?? move.type;
  if (attacker.ability === "うるおいボイス" && fx.sound) return "みず";
  const skin = SKIN_TYPE[attacker.ability ?? ""];
  if (skin && move.type === "ノーマル" && !SKIN_EXEMPT.has(move.name)) return skin;
  return move.type;
}

function hasStab(attacker: BattlePokemon, moveType: string, mode: StabMode) {
  const originalStab = attacker.types.includes(moveType);
  if (mode === "none") return false;
  if (mode === "on") return true;
  if (mode === "off") return originalStab;
  if (isTypeChangeAbility(attacker.ability)) return true;
  return originalStab;
}

export function stabMod(attacker: BattlePokemon, moveType: string, mode: StabMode) {
  if (!hasStab(attacker, moveType, mode)) return 4096;
  return attacker.ability === "てきおうりょく" ? Q.x2 : Q.x15;
}

export function immunityMod(defender: BattlePokemon, move: BattleMove, moveType: string, typeMult: number) {
  const rule = getAbilityEffect(defender.ability).rule;
  const fx = getMoveEffect(move.name);
  if (rule === "flashfire" && moveType === "ほのお") return 0;
  if ((rule === "waterabsorb" || rule === "stormdrain" || rule === "dryskin") && moveType === "みず") return 0;
  if ((rule === "voltabsorb" || rule === "lightningrod" || rule === "motordrive") && moveType === "でんき") return 0;
  if (rule === "sapsipper" && moveType === "くさ") return 0;
  if (rule === "eartheater" && moveType === "じめん") return 0;
  if (rule === "levitate" && moveType === "じめん" && defender.item !== "くろいてっきゅう") return 0;
  if (rule === "wonderguard" && typeMult <= 1) return 0;
  if (rule === "bulletproof" && fx.bullet) return 0;
  if (rule === "soundproof" && fx.sound) return 0;
  return 1;
}

export function facadeBoost(field: FieldState) {
  return field.status === "brn" || field.status === "par" || field.status === "psn" || field.status === "tox";
}

export function userOffenseBoost(attacker: BattlePokemon, moveType: string, field: FieldState) {
  const pinch = PINCH_TYPE[attacker.ability ?? ""];
  return Boolean(pinch && pinch === moveType && field.hpPercent <= 33);
}

import { getAbilityEffect } from "@/lib/effects/abilities";
import type { FieldState } from "@/lib/battle/field";
import { TYPE_BOOST_ITEMS } from "@/lib/effects/items";
import { getMoveEffect, pokemonWeightKg } from "@/lib/effects/moves";
import type { BattleMove, BattlePokemon, StatKey, Stats } from "@/lib/battle/types";
import { attackingWeather, facadeBoost, isContact, isGrounded, SKIN_EXEMPT, SKIN_TYPE, terrainType, usesUserAttack, usesUserSpa, userOffenseBoost } from "@/lib/damage/context";
import { OVERLORD, Q, pokeFloor, qApply } from "@/lib/damage/quant";

function lowKickPower(kg: number) {
  if (kg >= 200) return 120;
  if (kg >= 100) return 100;
  if (kg >= 50) return 80;
  if (kg >= 25) return 60;
  if (kg >= 10) return 40;
  return 20;
}

function heavySlamPower(atkKg: number, defKg: number) {
  const wr = atkKg / Math.max(0.1, defKg);
  if (wr >= 5) return 120;
  if (wr >= 4) return 100;
  if (wr >= 3) return 80;
  if (wr >= 2) return 60;
  return 40;
}

function flailPower(hpPercent: number) {
  const p = pokeFloor((48 * hpPercent) / 100);
  if (p <= 1) return 200;
  if (p <= 4) return 150;
  if (p <= 9) return 100;
  if (p <= 16) return 80;
  if (p <= 32) return 40;
  return 20;
}

function electroBallPower(aSpe: number, dSpe: number) {
  const r = dSpe / Math.max(1, aSpe);
  if (r >= 1) return 40;
  if (r > 0.5) return 60;
  if (r > 1 / 3) return 80;
  if (r > 0.25) return 120;
  return 150;
}

function gyroBallPower(aSpe: number, dSpe: number) {
  return Math.min(150, Math.max(1, pokeFloor((25 * dSpe) / Math.max(1, aSpe)) + 1));
}

export function basePower(
  move: BattleMove,
  attacker: BattlePokemon,
  defender: BattlePokemon,
  aStats: Stats,
  dStats: Stats,
  field: FieldState,
  hitIndex: number,
): number {
  const fx = getMoveEffect(move.name);
  const rule = fx.powerRule;
  const raw = move.power || fx.power;
  const foeHp = field.foeHpPercent / 100;

  switch (rule) {
    case "lastrespects":
      return 50 + 50 * field.faintedAllies;
    case "ragefist":
      return Math.min(350, 50 + 50 * field.timesHit);
    case "heavyslam":
      return heavySlamPower(pokemonWeightKg(attacker.name), pokemonWeightKg(defender.name));
    case "lowkick":
      return lowKickPower(pokemonWeightKg(defender.name));
    case "electroball":
      return electroBallPower(aStats.spe, dStats.spe);
    case "gyroball":
      return gyroBallPower(aStats.spe, dStats.spe);
    case "storedpower":
      return 20 + 20 * field.boostStages;
    case "acrobatics":
      return raw * (attacker.item ? 1 : 2);
    case "weatherball":
      return raw * (attackingWeather(attacker, field) !== "none" ? 2 : 1);
    case "terrainpulse":
      return raw * (field.terrain !== "none" && isGrounded(attacker, field) ? 2 : 1);
    case "risingvoltage":
      return raw * (field.terrain === "electric" && isGrounded(defender, field) ? 2 : 1);
    case "psyblade":
      return pokeFloor(raw * (field.terrain === "electric" ? 1.5 : 1));
    case "eruption":
      return Math.max(1, pokeFloor((150 * field.hpPercent) / 100));
    case "flail":
      return flailPower(field.hpPercent);
    case "crushgrip": {
      const ratio = pokeFloor(foeHp * 4096);
      return Math.max(1, pokeFloor(pokeFloor((120 * 100 * ratio + 2047) / 4096) / 100));
    }
    case "hardpress": {
      const ratio = pokeFloor(foeHp * 4096);
      return Math.max(1, pokeFloor(pokeFloor((100 * 100 * ratio + 2047) / 4096) / 100));
    }
    case "tripleaxel":
      return 20 * hitIndex;
    case "triplekick":
      return 10 * hitIndex;
    case "watershuriken":
      return 15;
    case "punishment":
      return Math.min(200, 60 + 20 * field.boostStages);
    default:
      return Math.max(0, raw);
  }
}

export function bpMods(
  power: number,
  move: BattleMove,
  moveType: string,
  attacker: BattlePokemon,
  defender: BattlePokemon,
  field: FieldState,
  typeMult: number,
): number {
  const fx = getMoveEffect(move.name);
  const rule = fx.powerRule;
  const mods: number[] = [];

  if (rule === "knockoff" && field.foeHasItem) mods.push(Q.x15);
  if (rule === "brine" && field.foeHpPercent <= 50) mods.push(Q.x2);
  if (rule === "venoshock" && (field.foeStatus === "psn" || field.foeStatus === "tox")) mods.push(Q.x2);
  if (rule === "hex" && field.foeStatus !== "none") mods.push(Q.x2);
  if (rule === "expandingforce" && field.terrain === "psychic" && isGrounded(attacker, field)) mods.push(Q.x15);
  if (rule === "mistyexplosion" && field.terrain === "misty" && isGrounded(attacker, field)) mods.push(Q.x15);
  const attackWeather = attackingWeather(attacker, field);
  if (rule === "solarhalf" && attackWeather !== "none" && attackWeather !== "sun") mods.push(Q.x05);
  if (rule === "collision" && typeMult > 1) mods.push(5461);
  if (rule === "steelroller" && field.terrain === "none") return 0;
  if (rule === "facade" && facadeBoost(field)) mods.push(Q.x2);
  if (rule === "payback" && field.movesLast) mods.push(Q.x2);
  if (rule === "revenge" && field.tookDamage) mods.push(Q.x2);
  if (rule === "boltbeak" && !field.movesLast) mods.push(Q.x2);

  if (attacker.item === "パンチグローブ" && fx.punch) mods.push(Q.punchglove);
  if (attacker.item === "ちからのハチマキ" && move.category === "physical") mods.push(Q.x11);
  if (attacker.item === "ものしりメガネ" && move.category === "special") mods.push(Q.x11);
  if (attacker.item === "ノーマルジュエル" && moveType === "ノーマル") mods.push(Q.gem);
  if (attacker.ability === "かたいツメ" && isContact(move, attacker)) mods.push(Q.x13);
  if (attacker.ability === "てつのこぶし" && fx.punch) mods.push(Q.x12);
  if (attacker.ability === "メガランチャー" && fx.pulse) mods.push(Q.x15);
  if (attacker.ability === "がんじょうあご" && fx.bite) mods.push(Q.x15);
  if (attacker.ability === "きれあじ" && fx.slicing) mods.push(Q.x15);
  if (attacker.ability === "すてみ" && fx.recoil) mods.push(Q.x12);
  if (getAbilityEffect(attacker.ability).rule === "waterbubble" && moveType === "みず") mods.push(Q.x2);
  if (getAbilityEffect(attacker.ability).rule === "punkrock" && fx.sound) mods.push(Q.x13);
  if (attacker.ability === "すなのちから" && field.weather === "sand" && (moveType === "いわ" || moveType === "じめん" || moveType === "はがね")) {
    mods.push(Q.x13);
  }
  if (attacker.ability === "はがねのせいしん" && moveType === "はがね") mods.push(Q.x15);
  if (attacker.ability === "アナライズ" && field.movesLast) mods.push(Q.x13);
  if (attacker.ability === "そうだいしょう" && field.faintedAllies > 0) mods.push(OVERLORD[Math.min(5, field.faintedAllies)] ?? 4096);
  if (attacker.ability === "ほのおのたてがみ" && moveType === "ほのお") mods.push(Q.x15);
  if (attacker.ability === "もらいび" && field.flashFire && moveType === "ほのお") mods.push(Q.x15);
  if (moveType === "フェアリー" && (attacker.ability === "フェアリーオーラ" || defender.ability === "フェアリーオーラ")) mods.push(Q.aura);
  if (SKIN_TYPE[attacker.ability ?? ""] && move.type === "ノーマル" && !SKIN_EXEMPT.has(move.name)) mods.push(Q.x12);
  const itemType = attacker.item ? TYPE_BOOST_ITEMS[attacker.item] : undefined;
  if (itemType && itemType === moveType) mods.push(Q.x12);
  if (isGrounded(attacker, field) && field.terrain !== "none" && moveType === terrainType(field.terrain) && field.terrain !== "misty") {
    mods.push(Q.x13);
  }
  if (field.terrain === "grassy" && (move.name === "じしん" || move.name === "じならし" || move.name === "マグニチュード")) {
    mods.push(Q.x05);
  }

  let p = Math.max(0, qApply(power, mods));
  if (attacker.ability === "テクニシャン" && p <= 60) p = qApply(p, [Q.x15]);
  return p;
}

export function weatherQ(moveType: string, moveName: string, attacker: BattlePokemon, field: FieldState) {
  const weather = attackingWeather(attacker, field);
  if (weather === "sun") {
    if (moveName === "ハイドロスチーム") return Q.x15;
    if (moveType === "ほのお") return Q.x15;
    if (moveType === "みず") return Q.x05;
  }
  if (weather === "rain") {
    if (moveType === "みず") return Q.x15;
    if (moveType === "ほのお") return Q.x05;
  }
  return 4096;
}

function typicalHitCount(min: number, max: number) {
  if (min === max) return min;
  if (min === 2 && max === 5) return 3;
  if (min === 4 && max === 5) return 4;
  if (min === 1 && max === 3) return 3;
  if (max === 10) return 10;
  return max;
}

export function hitsFor(move: BattleMove, attacker: BattlePokemon, field: FieldState): { min: number; max: number } {
  const fx = getMoveEffect(move.name);
  let min = fx.hitsMin;
  let max = fx.hitsMax;
  if (attacker.ability === "スキルリンク") {
    min = max;
  }
  if (attacker.item === "いかさまダイス" && fx.hitsMin === 2 && fx.hitsMax === 5) {
    min = 4;
    max = 5;
  }
  if (field.hitsMode === "min") return { min, max: min };
  if (field.hitsMode === "max") return { min: max, max };
  if (field.hitsMode === "range") return { min, max };
  const n = typicalHitCount(min, max);
  return { min: n, max: n };
}

export function attackValue(
  raw: number,
  attacker: BattlePokemon,
  move: BattleMove,
  moveType: string,
  field: FieldState,
  offKey: StatKey,
  fromUser: boolean,
) {
  const mods: number[] = [];
  if (attacker.ability === "はりきり" && move.category === "physical") mods.push(Q.x15);
  if (attacker.ability === "サンパワー" && move.category === "special" && attackingWeather(attacker, field) === "sun") mods.push(Q.x15);
  if (attacker.ability === "こんじょう" && field.status !== "none" && usesUserAttack(move)) mods.push(Q.x15);
  if (fromUser && (offKey === "atk" || offKey === "spa") && userOffenseBoost(attacker, moveType, field)) mods.push(Q.x15);
  if (fromUser && (offKey === "atk" || offKey === "spa") && attacker.ability === "とうそうしん") {
    if (field.rivalry === "same") mods.push(Q.x125);
    if (field.rivalry === "opposite") mods.push(Q.x075);
  }
  if (offKey === "atk" && (attacker.ability === "ちからもち" || attacker.ability === "ヨガパワー")) mods.push(Q.x2);
  if (attacker.item === "こだわりハチマキ" && usesUserAttack(move)) mods.push(Q.x15);
  if (attacker.item === "こだわりメガネ" && usesUserSpa(move)) mods.push(Q.x15);
  if (attacker.item === "でんきだま" && attacker.name === "ピカチュウ" && (usesUserAttack(move) || usesUserSpa(move))) mods.push(Q.x2);
  return Math.max(1, qApply(raw, mods));
}

export function defenseValue(raw: number, defender: BattlePokemon, move: BattleMove) {
  const mods: number[] = [];
  const fx = getMoveEffect(move.name);
  const usesSpd = fx.defensiveStat === "spd" || (!fx.defensiveStat && move.category === "special");
  if (defender.item === "しんかのきせき") mods.push(Q.x15);
  if (defender.item === "とつげきチョッキ" && usesSpd) mods.push(Q.x15);
  return Math.max(1, qApply(raw, mods));
}

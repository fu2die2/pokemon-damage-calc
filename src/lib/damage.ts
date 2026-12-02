import { getAbilityEffect } from "@/lib/ability-effects";
import { DEFAULT_FIELD, type FieldState, type Weather } from "@/lib/field";
import { RESIST_BERRIES, TYPE_BOOST_ITEMS } from "@/lib/item-effects";
import { getMoveEffect, isTypeChangeAbility, pokemonWeightKg } from "@/lib/move-effects";
import { applyStatStage, calcAllStats } from "@/lib/stats";
import { applyTypeChart, typeEffectiveness, typeLabel } from "@/lib/type-chart";
import type { BattleMove, BattlePokemon, DamageResult, StatKey, Stats } from "@/lib/types";

export type StabMode = "auto" | "on" | "off" | "none";

export type CalcOptions = {
  stab?: StabMode;
  field?: FieldState;
};

function pokeFloor(n: number) {
  return Math.floor(n);
}

/** 4096基準の五捨五超入（0.5以下切り捨て、0.5超切り上げ）。 */
function qChain(mods: number[]) {
  let m = 4096;
  for (const mod of mods) {
    if (mod === 4096) continue;
    m = pokeFloor((m * mod + 2047) / 4096);
  }
  return m;
}

function qApply(value: number, mods: number[]) {
  const m = qChain(mods);
  if (m === 4096) return value;
  return pokeFloor((value * m + 2047) / 4096);
}

const Q = {
  x2: 8192,
  x15: 6144,
  aura: 5461,
  x13: 5325,
  lifeorb: 5324,
  x12: 4915,
  x11: 4505,
  gem: 5325,
  punchglove: 4505,
  x125: 5120,
  x075: 3072,
  x05: 2048,
} as const;

/** そうだいしょう。瀕死1体につき威力10%、最大50%。 */
const OVERLORD = [4096, 4506, 4915, 5325, 5734, 6144] as const;

const PINCH_TYPE: Record<string, string> = {
  もうか: "ほのお",
  げきりゅう: "みず",
  しんりょく: "くさ",
  むしのしらせ: "むし",
};

const SKIN_TYPE: Record<string, string> = {
  スカイスキン: "ひこう",
  フェアリースキン: "フェアリー",
  フリーズスキン: "こおり",
  ドラゴンスキン: "ドラゴン",
};

const SKIN_EXEMPT = new Set([
  "わるあがき",
  "ウェザーボール",
  "めざめるパワー",
  "さばきのつぶて",
  "テクノバスター",
  "マルチアタック",
  "テラバースト",
  "だいちのはどう",
]);

const SCREEN_BREAK = new Set(["かわらわり", "サイコファング", "レイジングブル"]);

function usesUserAttack(move: BattleMove) {
  const fx = getMoveEffect(move.name);
  return move.category === "physical" && fx.offensivePokemon !== "target" && (!fx.offensiveStat || fx.offensiveStat === "atk");
}

function usesUserSpa(move: BattleMove) {
  const fx = getMoveEffect(move.name);
  return move.category === "special" && fx.offensivePokemon !== "target" && (!fx.offensiveStat || fx.offensiveStat === "spa");
}

function koLabel(min: number, max: number, hp: number) {
  if (min >= hp) return "確定1発";
  if (max >= hp) return "乱数1発";
  if (min * 2 >= hp) return "確定2発";
  if (max * 2 >= hp) return "乱数2発";
  if (min * 3 >= hp) return "確定3発";
  if (max * 3 >= hp) return "乱数3発";
  return "4発以上";
}

function isContact(move: BattleMove, attacker: BattlePokemon) {
  const flags = getMoveEffect(move.name);
  if (attacker.item === "パンチグローブ" && flags.punch) return false;
  return flags.contact;
}

function isGrounded(poke: BattlePokemon, field: FieldState) {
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

function terrainType(terrain: FieldState["terrain"]): string | null {
  if (terrain === "electric") return "でんき";
  if (terrain === "grassy") return "くさ";
  if (terrain === "psychic") return "エスパー";
  if (terrain === "misty") return "フェアリー";
  return null;
}

function attackingWeather(attacker: BattlePokemon, field: FieldState): Weather {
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

function stabMod(attacker: BattlePokemon, moveType: string, mode: StabMode) {
  if (!hasStab(attacker, moveType, mode)) return 4096;
  return attacker.ability === "てきおうりょく" ? Q.x2 : Q.x15;
}

function immunityMod(defender: BattlePokemon, move: BattleMove, moveType: string, typeMult: number) {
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

function basePower(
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

function bpMods(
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

function weatherQ(moveType: string, moveName: string, attacker: BattlePokemon, field: FieldState) {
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

function hitsFor(move: BattleMove, attacker: BattlePokemon, field: FieldState): { min: number; max: number } {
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

function oneHitRolls(args: {
  power: number;
  atk: number;
  def: number;
  moveType: string;
  defenderTypes: string[];
  stab: number;
  weather: number;
  burn: number;
  finalMods: number[];
  immune: boolean;
}): number[] {
  const { power, atk, def, moveType, defenderTypes, stab, weather, burn, finalMods, immune } = args;
  if (power <= 0 || immune) {
    return Array.from({ length: 16 }, () => 0);
  }
  let base = pokeFloor(pokeFloor((22 * power * atk) / def) / 50) + 2;
  base = qApply(base, [weather]);
  const rolls: number[] = [];
  for (let r = 85; r <= 100; r += 1) {
    let dmg = pokeFloor((base * r) / 100);
    dmg = qApply(dmg, [stab]);
    dmg = applyTypeChart(dmg, moveType, defenderTypes);
    dmg = qApply(dmg, [burn]);
    dmg = qApply(dmg, finalMods);
    rolls.push(Math.max(1, dmg));
  }
  return rolls;
}

function addRolls(a: number[], b: number[]) {
  return a.map((v, i) => v + b[i]);
}

function scaleRolls(rolls: number[], hits: number) {
  return rolls.map((v) => v * hits);
}

function resultFromRolls(rolls: number[], hp: number, immune: boolean): DamageResult {
  const min = rolls[0] ?? 0;
  const max = rolls[rolls.length - 1] ?? 0;
  return {
    min,
    max,
    minPercent: Math.round((min / hp) * 1000) / 10,
    maxPercent: Math.round((max / hp) * 1000) / 10,
    ko: immune ? "無効" : koLabel(min, max, hp),
    rolls,
  };
}

function facadeBoost(field: FieldState) {
  return field.status === "brn" || field.status === "par" || field.status === "psn" || field.status === "tox";
}

function userOffenseBoost(attacker: BattlePokemon, moveType: string, field: FieldState) {
  const pinch = PINCH_TYPE[attacker.ability ?? ""];
  return Boolean(pinch && pinch === moveType && field.hpPercent <= 33);
}

function attackValue(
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

function defenseValue(raw: number, defender: BattlePokemon, move: BattleMove) {
  const mods: number[] = [];
  const fx = getMoveEffect(move.name);
  const usesSpd = fx.defensiveStat === "spd" || (!fx.defensiveStat && move.category === "special");
  if (defender.item === "しんかのきせき") mods.push(Q.x15);
  if (defender.item === "とつげきチョッキ" && usesSpd) mods.push(Q.x15);
  return Math.max(1, qApply(raw, mods));
}

/** 第9世代・レベル50。技効果・連続技・天候フィールドを反映。 */
export function calcDamage(attacker: BattlePokemon, defender: BattlePokemon, move: BattleMove, options: CalcOptions = {}): DamageResult {
  const field = options.field ?? DEFAULT_FIELD;
  const level = attacker.level ?? 50;
  const aStats = calcAllStats(attacker.base, attacker.ivs, attacker.evs, attacker.nature, level);
  const dStats = calcAllStats(defender.base, defender.ivs, defender.evs, defender.nature, defender.level ?? 50);
  const fx = getMoveEffect(move.name);
  const hp = dStats.hp;
  const rule = fx.powerRule;

  if (rule === "superfang") {
    const dmg = Math.max(1, pokeFloor((hp * field.foeHpPercent) / 100 / 2));
    return resultFromRolls(Array.from({ length: 16 }, () => dmg), hp, false);
  }
  if (rule === "level") {
    return resultFromRolls(Array.from({ length: 16 }, () => level), hp, false);
  }
  if (rule === "fixed40") {
    return resultFromRolls(Array.from({ length: 16 }, () => 40), hp, false);
  }
  if (rule === "fixed20") {
    return resultFromRolls(Array.from({ length: 16 }, () => 20), hp, false);
  }
  if (rule === "finalgambit") {
    const aHp = Math.max(1, pokeFloor((aStats.hp * field.hpPercent) / 100));
    return resultFromRolls(Array.from({ length: 16 }, () => aHp), hp, false);
  }

  const moveType = resolveMoveType(move, attacker, field);
  const grounded = defender.item === "くろいてっきゅう";
  const chartTypes = moveType === "じめん" && grounded ? defender.types.filter((type) => type !== "ひこう") : defender.types;
  let typeMult = typeEffectiveness(moveType, chartTypes);
  if (moveType === "じめん" && defender.item === "ふうせん" && !grounded && move.name !== "サウザンアロー") typeMult = 0;
  const isPhysical = (move.category === "physical" || fx.category === "physical") && fx.defensiveStat !== "spd";
  const offSource = fx.offensivePokemon === "target" ? dStats : aStats;
  const offKey: StatKey = fx.offensiveStat ?? (isPhysical || move.category === "physical" ? "atk" : "spa");
  const defKey: StatKey =
    fx.defensiveStat ??
    (move.category === "physical" && fx.defensiveStat !== "spd" ? "def" : move.category === "special" ? "spd" : isPhysical ? "def" : "spd");
  const offStages = fx.offensivePokemon === "target" ? defender.stages : attacker.stages;
  const atkStat = applyStatStage(offSource[offKey], offStages?.[offKey] ?? 0);
  const defStat = applyStatStage(dStats[defKey], defender.stages?.[defKey] ?? 0);

  const physicalHit = move.category === "physical" && fx.defensiveStat !== "spd";
  let defVal = defStat;
  if (field.weather === "sand" && defender.types.includes("いわ") && !physicalHit) {
    defVal = qApply(defVal, [Q.x15]);
  }
  if (field.weather === "snow" && defender.types.includes("こおり") && physicalHit) {
    defVal = qApply(defVal, [Q.x15]);
  }

  let atkVal = attackValue(atkStat, attacker, move, moveType, field, offKey, fx.offensivePokemon !== "target");
  const defenderRule = getAbilityEffect(defender.ability).rule;
  if (defenderRule === "thickfat" && (moveType === "ほのお" || moveType === "こおり")) {
    atkVal = qApply(atkVal, [Q.x05]);
  }
  if (defenderRule === "heatproof" && moveType === "ほのお") {
    atkVal = qApply(atkVal, [Q.x05]);
  }
  const d = defenseValue(defVal, defender, move);
  const a = atkVal;

  const stab = stabMod(attacker, moveType, options.stab ?? "auto");
  const contact = isContact(move, attacker);
  const immuneAbil = immunityMod(defender, move, moveType, typeMult) === 0;
  const weather = weatherQ(moveType, move.name, attacker, field);
  const burned =
    field.status === "brn" && usesUserAttack(move) && attacker.ability !== "こんじょう" && rule !== "facade" ? Q.x05 : 4096;

  const finalMods: number[] = [];
  if (attacker.item === "いのちのたま") finalMods.push(Q.lifeorb);
  if (attacker.item === "たつじんのおび" && typeMult > 1) finalMods.push(Q.x12);
  const berry = defender.item ? RESIST_BERRIES[defender.item] : undefined;
  if (berry && berry.type === moveType && typeMult > 0 && (!berry.onlySuper || typeMult > 1)) finalMods.push(Q.x05);
  if (defenderRule === "filter" && typeMult > 1) finalMods.push(Q.x075);
  if ((defenderRule === "multiscale" || defenderRule === "shadowshield") && field.foeHpPercent >= 100) finalMods.push(Q.x05);
  if (defenderRule === "fluffy" && contact) finalMods.push(Q.x05);
  if (defenderRule === "fluffy" && moveType === "ほのお") finalMods.push(Q.x2);
  if (defenderRule === "auraguard" && contact) finalMods.push(Q.x05);
  if (defenderRule === "furcoat" && move.category === "physical") finalMods.push(Q.x05);
  if (defenderRule === "dryskin" && moveType === "ほのお") finalMods.push(5120);
  if (defenderRule === "waterbubble" && moveType === "ほのお") finalMods.push(Q.x05);
  if (defenderRule === "purifyingsalt" && moveType === "ゴースト") finalMods.push(Q.x05);
  if (defenderRule === "punkrock" && getMoveEffect(move.name).sound) finalMods.push(Q.x05);
  if (field.terrain === "misty" && moveType === "ドラゴン" && isGrounded(defender, field)) finalMods.push(Q.x05);
  if (attacker.ability !== "すりぬけ" && !SCREEN_BREAK.has(move.name)) {
    if (field.reflect && move.category === "physical") finalMods.push(Q.x05);
    if (field.lightScreen && move.category === "special") finalMods.push(Q.x05);
  }
  if (attacker.ability === "はりこみ" && field.foeSwitched) finalMods.push(Q.x2);

  if (rule === "steelroller" && field.terrain === "none") {
    return resultFromRolls(Array.from({ length: 16 }, () => 0), hp, true);
  }
  if (defenderRule === "disguise" && typeMult > 0 && !immuneAbil) {
    const chip = Math.max(1, pokeFloor(hp / 8));
    return resultFromRolls(Array.from({ length: 16 }, () => chip), hp, false);
  }

  const hitRange = hitsFor(move, attacker, field);
  const escalating = rule === "tripleaxel" || rule === "triplekick";
  const immune = typeMult === 0 || immuneAbil;

  const makeHit = (hitIndex: number) => {
    const bp = bpMods(basePower(move, attacker, defender, aStats, dStats, field, hitIndex), move, moveType, attacker, defender, field, typeMult);
    return oneHitRolls({
      power: bp,
      atk: a,
      def: d,
      moveType,
      defenderTypes: chartTypes,
      stab,
      weather,
      burn: burned,
      finalMods,
      immune,
    });
  };

  let minRolls: number[];
  let maxRolls: number[];

  if (escalating) {
    const sumHits = (n: number) => {
      let acc = Array.from({ length: 16 }, () => 0);
      for (let i = 1; i <= n; i += 1) acc = addRolls(acc, makeHit(i));
      return acc;
    };
    minRolls = sumHits(hitRange.min);
    maxRolls = hitRange.max === hitRange.min ? minRolls : sumHits(hitRange.max);
  } else if (hitRange.min === hitRange.max) {
    const one = makeHit(1);
    minRolls = scaleRolls(one, hitRange.min);
    maxRolls = minRolls;
  } else {
    const one = makeHit(1);
    minRolls = scaleRolls(one, hitRange.min);
    maxRolls = scaleRolls(one, hitRange.max);
  }

  const merged = minRolls.map((v, i) => (i === 0 ? v : i === 15 ? maxRolls[15] : pokeFloor((v + maxRolls[i]) / 2)));
  merged[0] = minRolls[0];
  merged[15] = maxRolls[15];
  if (attacker.ability === "おやこあい" && hitRange.max === 1 && !escalating) {
    for (let i = 0; i < merged.length; i += 1) merged[i] += qApply(merged[i], [1024]);
  }
  return resultFromRolls(merged, hp, immune);
}

function hitLabel(move: BattleMove, attacker: BattlePokemon, field: FieldState) {
  const range = hitsFor(move, attacker, field);
  const fx = getMoveEffect(move.name);
  if (fx.hitsMax <= 1) return undefined;
  if (range.min === range.max) return `${range.min}ヒット`;
  return `${range.min}〜${range.max}ヒット`;
}

function stabCases(attacker: BattlePokemon): Array<{ mode: StabMode; prefix?: string }> {
  if (!isTypeChangeAbility(attacker.ability)) return [{ mode: "auto" }];
  return [
    { mode: "none", prefix: "不一致" },
    { mode: "on", prefix: "一致" },
  ];
}

export function calcDamageLines(attacker: BattlePokemon, defender: BattlePokemon, move: BattleMove, field: FieldState = DEFAULT_FIELD) {
  const fx = getMoveEffect(move.name);
  const extra: string[] = [];
  if (fx.powerRule === "lastrespects") extra.push(`瀕死${field.faintedAllies}`);
  if (fx.powerRule === "ragefist") extra.push(`被弾${field.timesHit}`);
  const hit = hitLabel(move, attacker, field);
  if (hit) extra.push(hit);

  const stabs = stabCases(attacker);

  const conds: Array<{ patch: Partial<FieldState>; prefix?: string }> =
    fx.powerRule === "payback"
      ? [
          { patch: { movesLast: false }, prefix: "先攻" },
          { patch: { movesLast: true }, prefix: "後攻" },
        ]
      : fx.powerRule === "revenge"
        ? [
            { patch: { tookDamage: false }, prefix: "被弾なし" },
            { patch: { tookDamage: true }, prefix: "被弾後" },
          ]
        : fx.powerRule === "boltbeak"
          ? [
              { patch: { movesLast: true }, prefix: "後攻" },
              { patch: { movesLast: false }, prefix: "先攻" },
            ]
          : [{ patch: {} }];

  return stabs.flatMap((stab) =>
    conds.map((cond) => {
      const result = calcDamage(attacker, defender, move, { stab: stab.mode, field: { ...field, ...cond.patch } });
      const label = [stab.prefix, cond.prefix, extra.join("・")].filter(Boolean).join(" / ") || undefined;
      return { label, result };
    }),
  );
}

export function formatDamageLine(result: DamageResult, typeMult: number) {
  return `${result.min}〜${result.max} (${result.minPercent}〜${result.maxPercent}%) ${result.ko} / ${typeLabel(typeMult)}`;
}

export function spreadToStats(spread: {
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
}): Stats {
  return {
    hp: spread.hp,
    atk: spread.atk,
    def: spread.def,
    spa: spread.spa,
    spd: spread.spd,
    spe: spread.spe,
  };
}

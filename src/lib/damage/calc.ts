import { getAbilityEffect } from "@/lib/effects/abilities";
import { DEFAULT_FIELD, type FieldState } from "@/lib/battle/field";
import { RESIST_BERRIES } from "@/lib/effects/items";
import { getMoveEffect, isTypeChangeAbility } from "@/lib/effects/moves";
import { applyStatStage, calcAllStats } from "@/lib/stats/calc";
import { typeEffectiveness, typeLabel } from "@/lib/battle/type-chart";
import type { BattleMove, BattlePokemon, DamageResult, StatKey, Stats } from "@/lib/battle/types";
import { SCREEN_BREAK, immunityMod, isContact, isGrounded, resolveMoveType, stabMod, usesUserAttack } from "@/lib/damage/context";
import { attackValue, basePower, bpMods, defenseValue, hitsFor, weatherQ } from "@/lib/damage/power";
import { Q, addRolls, oneHitRolls, pokeFloor, qApply, resultFromRolls, scaleRolls } from "@/lib/damage/quant";
import type { CalcOptions, StabMode } from "@/lib/damage/types";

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

import { applyTypeChart } from "@/lib/battle/type-chart";
import type { DamageResult } from "@/lib/battle/types";

export function pokeFloor(n: number) {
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

export function qApply(value: number, mods: number[]) {
  const m = qChain(mods);
  if (m === 4096) return value;
  return pokeFloor((value * m + 2047) / 4096);
}

export const Q = {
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
export const OVERLORD = [4096, 4506, 4915, 5325, 5734, 6144] as const;

function koLabel(min: number, max: number, hp: number) {
  if (min >= hp) return "確定1発";
  if (max >= hp) return "乱数1発";
  if (min * 2 >= hp) return "確定2発";
  if (max * 2 >= hp) return "乱数2発";
  if (min * 3 >= hp) return "確定3発";
  if (max * 3 >= hp) return "乱数3発";
  return "4発以上";
}

export function oneHitRolls(args: {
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

export function addRolls(a: number[], b: number[]) {
  return a.map((v, i) => v + b[i]);
}

export function scaleRolls(rolls: number[], hits: number) {
  return rolls.map((v) => v * hits);
}

export function resultFromRolls(rolls: number[], hp: number, immune: boolean): DamageResult {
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

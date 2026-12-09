import { describe, expect, it } from "vitest";
import type { BattleMove, BattlePokemon, Stats } from "@/lib/battle/types";
import { calcDamage } from "@/lib/damage/calc";
import { ohkoChance } from "@/lib/damage/ko";
import { MAX_IVS, ZERO_EVS } from "@/lib/stats/calc";

const zero: Stats = { ...ZERO_EVS };

function pokemon(over: Partial<BattlePokemon> & Pick<BattlePokemon, "name" | "types" | "base">): BattlePokemon {
  return {
    evs: zero,
    ivs: MAX_IVS,
    nature: "まじめ",
    level: 50,
    ability: "",
    item: "",
    stages: { ...zero },
    ...over,
  };
}

const greninja = pokemon({
  name: "メガゲッコウガ",
  types: ["みず", "あく"],
  ability: "へんげんじざい",
  nature: "ひかえめ",
  base: { hp: 72, atk: 125, def: 77, spa: 133, spd: 81, spe: 142 },
  evs: { ...zero, hp: 2, spa: 32, spe: 32 },
});

const lastRespects: BattleMove = { name: "おはかまいり", type: "ゴースト", category: "physical", power: 50 };
const bodyPress: BattleMove = { name: "ボディプレス", type: "かくとう", category: "physical", power: 80 };

describe("ダメージ", () => {
  it("A特化イダイトウのおはかまいりは、てきおうりょくだと35〜42", () => {
    const attacker = pokemon({
      name: "イダイトウ（オス）",
      types: ["みず", "ゴースト"],
      ability: "てきおうりょく",
      nature: "いじっぱり",
      base: { hp: 120, atk: 112, def: 65, spa: 80, spd: 75, spe: 78 },
      evs: { ...zero, hp: 2, atk: 32, spe: 32 },
    });
    const result = calcDamage(attacker, greninja, lastRespects);
    expect([result.min, result.max]).toEqual([35, 42]);
  });

  it("同じおはかまいりでもすいすいなら一致1.5倍の26〜31", () => {
    const attacker = pokemon({
      name: "イダイトウ（オス）",
      types: ["みず", "ゴースト"],
      ability: "すいすい",
      nature: "いじっぱり",
      base: { hp: 120, atk: 112, def: 65, spa: 80, spd: 75, spe: 78 },
      evs: { ...zero, hp: 2, atk: 32, spe: 32 },
    });
    const result = calcDamage(attacker, greninja, lastRespects);
    expect([result.min, result.max]).toEqual([26, 31]);
  });

  it("アーマーガアのボディプレスは無振り78〜94、B特化108〜128", () => {
    const plain = pokemon({
      name: "アーマーガア",
      types: ["ひこう", "はがね"],
      ability: "プレッシャー",
      base: { hp: 98, atk: 87, def: 105, spa: 53, spd: 85, spe: 67 },
    });
    const bold = pokemon({
      ...plain,
      nature: "ずぶとい",
      evs: { ...zero, def: 32 },
    });
    expect([calcDamage(plain, greninja, bodyPress).min, calcDamage(plain, greninja, bodyPress).max]).toEqual([78, 94]);
    expect([calcDamage(bold, greninja, bodyPress).min, calcDamage(bold, greninja, bodyPress).max]).toEqual([108, 128]);
  });
});

describe("1発で倒せる確率", () => {
  it("乱数1発のときだけ、16通りのうち倒せる割合を出す", () => {
    const rolls = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25];
    expect(ohkoChance(rolls, 20, "乱数1発")).toBe(37.5);
    expect(ohkoChance(rolls, 20, "確定1発")).toBeNull();
    expect(ohkoChance(rolls, 20, "乱数2発")).toBeNull();
  });
});

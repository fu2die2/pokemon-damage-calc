import { describe, expect, it } from "vitest";
import { applyStatStage, calcStat, convertSpreadToAp, naturesForSide } from "@/lib/stats/calc";

describe("チャンピオンズの実数値", () => {
  it("攻撃32といじっぱりは、本編の252補正ありレベル50と同じになる", () => {
    expect(calcStat(112, 31, 32, 50, "いじっぱり", "atk")).toBe(180);
  });

  it("HPは種族値に75と能力ポイントを足す。ぬけにんの1は1のまま", () => {
    expect(calcStat(72, 31, 2, 50, "ひかえめ", "hp")).toBe(149);
    expect(calcStat(1, 31, 32, 50, "まじめ", "hp")).toBe(1);
  });

  it("性格補正なしの防御32は切り捨てない", () => {
    expect(calcStat(105, 31, 32, 50, "まじめ", "def")).toBe(157);
    expect(calcStat(105, 31, 32, 50, "ずぶとい", "def")).toBe(172);
  });

  it("本編の努力値が残っていても能力ポイントに直す", () => {
    expect(convertSpreadToAp({ hp: 252, atk: 252, def: 4, spa: 0, spd: 0, spe: 0 })).toEqual({
      hp: 32,
      atk: 32,
      def: 2,
      spa: 0,
      spd: 0,
      spe: 0,
    });
  });

  it("能力ランクはプラスなら (2+ランク)/2、マイナスなら 2/(2-ランク)", () => {
    expect(applyStatStage(100, 1)).toBe(150);
    expect(applyStatStage(100, -1)).toBe(66);
    expect(applyStatStage(100, 0)).toBe(100);
  });

  it("攻撃側の性格は攻撃か特攻を上げるものとまじめだけ", () => {
    const names = naturesForSide(["atk", "spa"]);
    expect(names).toContain("いじっぱり");
    expect(names).toContain("ひかえめ");
    expect(names).toContain("まじめ");
    expect(names).not.toContain("ずぶとい");
  });
});

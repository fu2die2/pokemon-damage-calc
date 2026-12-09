import { describe, expect, it } from "vitest";
import { typeEffectiveness } from "@/lib/battle/type-chart";

describe("タイプ相性", () => {
  it("複合タイプは倍率を掛ける", () => {
    expect(typeEffectiveness("みず", ["ほのお"])).toBe(2);
    expect(typeEffectiveness("ゴースト", ["みず", "あく"])).toBe(0.5);
    expect(typeEffectiveness("ノーマル", ["ゴースト"])).toBe(0);
    expect(typeEffectiveness("かくとう", ["ひこう", "はがね"])).toBe(1);
  });
});

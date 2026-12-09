import { describe, expect, it } from "vitest";
import { parseField } from "@/lib/battle/field";

describe("場の読み取り", () => {
  it("HP割合を省略したときは100%。1にはしない", () => {
    expect(parseField({}).hpPercent).toBe(100);
    expect(parseField({}).foeHpPercent).toBe(100);
    expect(parseField({ hpPercent: undefined }).hpPercent).toBe(100);
  });

  it("指定したHP割合はそのまま使う", () => {
    expect(parseField({ hpPercent: 33, foeHpPercent: 1 }).hpPercent).toBe(33);
    expect(parseField({ foeHpPercent: 1 }).foeHpPercent).toBe(1);
  });
});

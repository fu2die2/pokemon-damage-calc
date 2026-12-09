import { describe, expect, it } from "vitest";
import { spreadLabels } from "@/components/preview/model";

describe("プレ計算の列", () => {
  it("自分の攻撃は守りの4振り", () => {
    expect([...spreadLabels("ours")]).toEqual(["無振り", "H振り", "HB特化", "HD特化"]);
  });

  it("相手の攻撃は物理がA特化、特殊がC特化、ボディプレスはB特化", () => {
    expect([...spreadLabels("foe", { category: "physical" })]).toEqual(["無振り", "A特化"]);
    expect([...spreadLabels("foe", { category: "special" })]).toEqual(["無振り", "C特化"]);
    expect([...spreadLabels("foe", { name: "ボディプレス", category: "physical" })]).toEqual(["無振り", "B特化"]);
  });
});

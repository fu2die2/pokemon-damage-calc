import { describe, expect, it } from "vitest";
import { familyKey, formLabel, type Poke } from "@/components/dex/model";

function poke(slug: string, nameJa: string): Poke {
  return {
    slug,
    dexNo: 1,
    nameJa,
    types: [],
    abilities: [],
    hp: 1,
    atk: 1,
    def: 1,
    spa: 1,
    spd: 1,
    spe: 1,
    aliases: [],
    learnset: [],
    imageUrl: "",
    pokemonComUrl: "",
  };
}

describe("図鑑の姿グループ", () => {
  it("姿ごとのメガシャリタツと通常の姿を同じグループにする", () => {
    expect(familyKey("tatsugiri-curly")).toBe("tatsugiri");
    expect(familyKey("tatsugiri-curly-mega")).toBe("tatsugiri");
    expect(formLabel(poke("tatsugiri-curly-mega", "メガシャリタツ（そったすがた）"), "tatsugiri")).toBe("メガ（そったすがた）");
  });

  it("きずなへんげのゲッコウガをゲッコウガと同じグループにする", () => {
    expect(familyKey("greninja-battle-bond")).toBe("greninja");
    expect(familyKey("greninja-mega")).toBe("greninja");
    expect(formLabel(poke("greninja-battle-bond", "ゲッコウガ（きずなへんげ）"), "greninja")).toBe("きずなへんげ");
  });
});

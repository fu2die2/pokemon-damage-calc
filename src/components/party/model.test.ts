import { describe, expect, it } from "vitest";
import { megaCounterparts, type Poke } from "@/components/party/model";

function poke(slug: string): Poke {
  return { id: slug, slug, nameJa: slug, types: [], abilities: [] };
}

describe("メガシンカの対応", () => {
  const roster = [
    poke("tatsugiri-curly"),
    poke("tatsugiri-curly-mega"),
    poke("greninja"),
    poke("greninja-battle-bond"),
    poke("greninja-mega"),
  ];

  it("姿ごとのメガシャリタツを返す", () => {
    expect(megaCounterparts(poke("tatsugiri-curly"), roster).map((entry) => entry.slug)).toEqual(["tatsugiri-curly-mega"]);
  });

  it("きずなへんげのゲッコウガはメガゲッコウガへつなぐ", () => {
    expect(megaCounterparts(poke("greninja-battle-bond"), roster).map((entry) => entry.slug)).toEqual(["greninja-mega"]);
  });
});

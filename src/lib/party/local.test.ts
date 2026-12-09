import { beforeEach, describe, expect, it } from "vitest";
import { PARTY_STORAGE_KEY, parseClientParty, readStoredParty, writeStoredParty } from "@/lib/party/local";

beforeEach(() => localStorage.clear());

describe("パーティのローカル保存", () => {
  it("保存した中身を読み戻す", () => {
    writeStoredParty([{
      slot: 0,
      pokemonId: "abc",
      item: "メガストーン",
      ability: "きずなへんげ",
      nature: "いじっぱり",
      teraType: "",
      hpEv: 2,
      atkEv: 0,
      defEv: 0,
      spaEv: 32,
      spdEv: 0,
      speEv: 32,
      moves: ["あくのはどう"],
      pokemon: { id: "abc", nameJa: "ゲッコウガ", types: ["みず", "あく"], abilities: ["きずなへんげ"] },
    }]);
    expect(readStoredParty()?.[0]?.pokemon?.nameJa).toBe("ゲッコウガ");
    expect(readStoredParty()?.[0]?.spaEv).toBe(32);
    expect(localStorage.getItem(PARTY_STORAGE_KEY)).toContain("ゲッコウガ");
  });

  it("未保存はnull", () => {
    expect(readStoredParty()).toBeNull();
  });

  it("プレ計算へ渡す配列だけを受け取る", () => {
    expect(parseClientParty(undefined)).toBeNull();
    expect(parseClientParty([{ pokemonId: "abc", id: "local-0", hpEv: 252 }])?.[0]?.hpEv).toBe(32);
  });
});

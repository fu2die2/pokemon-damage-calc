import { describe, expect, it } from "vitest";
import { ATTACK_SHORTCUTS, DEFENSE_SHORTCUTS, HB_TOKKA, HD_TOKKA, findSpokenSpreads, shortcutSpread } from "@/lib/stats/shortcuts";

const byLabel = (label: string) => {
  const found = [...ATTACK_SHORTCUTS, ...DEFENSE_SHORTCUTS, HB_TOKKA, HD_TOKKA].find((shortcut) => shortcut.label === label);
  if (!found) throw new Error(label);
  return shortcutSpread(found);
};

describe("振りのショートカット", () => {
  it("特化は32とその能力を上げる性格、もう一方は0", () => {
    expect(byLabel("A特化")).toMatchObject({ atk: 32, spa: 0, natureHint: "いじっぱり" });
    expect(byLabel("C特化")).toMatchObject({ spa: 32, atk: 0, natureHint: "ひかえめ" });
    expect(byLabel("B特化")).toMatchObject({ def: 32, spd: 0, natureHint: "ずぶとい" });
    expect(byLabel("D特化")).toMatchObject({ spd: 32, def: 0, natureHint: "しんちょう" });
  });

  it("32のボタンとH振りはまじめ", () => {
    expect(byLabel("A32")).toMatchObject({ atk: 32, spa: 0, natureHint: "まじめ" });
    expect(byLabel("H振り")).toMatchObject({ hp: 32, def: 0, spd: 0, natureHint: "まじめ" });
    expect(byLabel("HB32")).toMatchObject({ hp: 32, def: 32, spd: 0, natureHint: "まじめ" });
  });

  it("HB特化はH32 B32 D0のずぶとい", () => {
    expect(shortcutSpread(HB_TOKKA)).toMatchObject({ hp: 32, def: 32, spd: 0, natureHint: "ずぶとい" });
    expect(shortcutSpread(HD_TOKKA)).toMatchObject({ hp: 32, spd: 32, def: 0, natureHint: "しんちょう" });
  });

  it("無振りは全部0のまじめ", () => {
    expect(byLabel("無振り")).toEqual({ hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0, natureHint: "まじめ" });
  });

  it("HB特化の中のHBは別の振りとして拾わない", () => {
    const hits = findSpokenSpreads("HB特化");
    expect(hits.map((hit) => hit.shortcut.label)).toEqual(["HB特化"]);
  });
});

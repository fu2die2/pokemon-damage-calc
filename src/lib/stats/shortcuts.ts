import { foldVoice } from "@/lib/voice/fold";
import { MAX_AP, natureForStat } from "@/lib/stats/calc";
import type { StatKey, Stats } from "@/lib/battle/types";

export type PointShortcut = {
  label: string;
  stats: StatKey[];
  /** true のとき上げ性格。false のときまじめ。 */
  specialize: boolean;
  zero?: StatKey[];
  /** 性格を決める能力。省略時は stats の先頭。 */
  natureStat?: StatKey;
  /** 性格を直接指定するとき。最速など、上げる能力と下げる能力がボタンと違う場合。 */
  nature?: string;
};

const ZERO_ALL: StatKey[] = ["hp", "atk", "def", "spa", "spd", "spe"];

export const ATTACK_SHORTCUTS: PointShortcut[] = [
  { label: "A特化", stats: ["atk"], specialize: true, zero: ["spa"] },
  { label: "C特化", stats: ["spa"], specialize: true, zero: ["atk"] },
  { label: "A32", stats: ["atk"], specialize: false, zero: ["spa"] },
  { label: "C32", stats: ["spa"], specialize: false, zero: ["atk"] },
  { label: "無振り", stats: [], specialize: false, zero: ZERO_ALL },
];

export const BODY_PRESS_SHORTCUTS: PointShortcut[] = [
  { label: "B特化", stats: ["def"], specialize: true, zero: ["atk", "spa"] },
  { label: "B32", stats: ["def"], specialize: false, zero: ["atk", "spa"] },
  { label: "無振り", stats: [], specialize: false, zero: ZERO_ALL },
];

export const DEFENSE_SHORTCUTS: PointShortcut[] = [
  { label: "H振り", stats: ["hp"], specialize: false, zero: ["def", "spd"] },
  { label: "B特化", stats: ["def"], specialize: true, zero: ["spd"] },
  { label: "D特化", stats: ["spd"], specialize: true, zero: ["def"] },
  { label: "HB32", stats: ["hp", "def"], specialize: false, zero: ["spd"] },
  { label: "HD32", stats: ["hp", "spd"], specialize: false, zero: ["def"] },
  { label: "無振り", stats: [], specialize: false, zero: ZERO_ALL },
];

/** 単発計算の HB特化 / HD特化 と同じ。H32 と上げる方32、もう一方は0。 */
export const HB_TOKKA: PointShortcut = {
  label: "HB特化",
  stats: ["hp", "def"],
  specialize: true,
  natureStat: "def",
  zero: ["spd"],
};
export const HD_TOKKA: PointShortcut = {
  label: "HD特化",
  stats: ["hp", "spd"],
  specialize: true,
  natureStat: "spd",
  zero: ["def"],
};

const ZERO_POINTS: Stats = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

/** 単発計算のボタンを、ポイント0から押したときの能力ポイントと性格。 */
export function shortcutSpread(shortcut: PointShortcut) {
  const points = pointsAfterShortcut(ZERO_POINTS, shortcut);
  return { ...points, natureHint: natureAfterShortcut(shortcut) };
}

const byLabel = (list: PointShortcut[], label: string) => {
  const found = list.find((shortcut) => shortcut.label === label);
  if (!found) throw new Error(`shortcut ${label} is missing`);
  return found;
};

/** 画面のボタンと同じ振り方。ボタンにない言い方だけ、特化は上げ性格・32はまじめで足す。 */
const SPOKEN: { phrase: string; shortcut: PointShortcut }[] = [
  { phrase: "最速AS", shortcut: { label: "最速AS", stats: ["atk", "spe"], specialize: true, zero: ["spa"], nature: "ようき" } },
  { phrase: "最速CS", shortcut: { label: "最速CS", stats: ["spa", "spe"], specialize: true, zero: ["atk"], nature: "おくびょう" } },
  { phrase: "ASぶっぱ", shortcut: { label: "ASぶっぱ", stats: ["atk", "spe"], specialize: true, natureStat: "atk", zero: ["spa"] } },
  { phrase: "CSぶっぱ", shortcut: { label: "CSぶっぱ", stats: ["spa", "spe"], specialize: true, natureStat: "spa", zero: ["atk"] } },
  { phrase: "Aぶっぱ", shortcut: byLabel(ATTACK_SHORTCUTS, "A特化") },
  { phrase: "Cぶっぱ", shortcut: byLabel(ATTACK_SHORTCUTS, "C特化") },
  { phrase: "HB特化", shortcut: HB_TOKKA },
  { phrase: "HD特化", shortcut: HD_TOKKA },
  { phrase: "HB32", shortcut: byLabel(DEFENSE_SHORTCUTS, "HB32") },
  { phrase: "HD32", shortcut: byLabel(DEFENSE_SHORTCUTS, "HD32") },
  { phrase: "H252", shortcut: byLabel(DEFENSE_SHORTCUTS, "H振り") },
  { phrase: "H32", shortcut: byLabel(DEFENSE_SHORTCUTS, "H振り") },
  { phrase: "H振り", shortcut: byLabel(DEFENSE_SHORTCUTS, "H振り") },
  { phrase: "A252", shortcut: byLabel(ATTACK_SHORTCUTS, "A32") },
  { phrase: "C252", shortcut: byLabel(ATTACK_SHORTCUTS, "C32") },
  { phrase: "B252", shortcut: { label: "B32", stats: ["def"], specialize: false, zero: ["spd"] } },
  { phrase: "D252", shortcut: { label: "D32", stats: ["spd"], specialize: false, zero: ["def"] } },
  { phrase: "A特化", shortcut: byLabel(ATTACK_SHORTCUTS, "A特化") },
  { phrase: "C特化", shortcut: byLabel(ATTACK_SHORTCUTS, "C特化") },
  { phrase: "B特化", shortcut: byLabel(DEFENSE_SHORTCUTS, "B特化") },
  { phrase: "D特化", shortcut: byLabel(DEFENSE_SHORTCUTS, "D特化") },
  { phrase: "A32", shortcut: byLabel(ATTACK_SHORTCUTS, "A32") },
  { phrase: "C32", shortcut: byLabel(ATTACK_SHORTCUTS, "C32") },
  { phrase: "B32", shortcut: { label: "B32", stats: ["def"], specialize: false, zero: ["spd"] } },
  { phrase: "D32", shortcut: { label: "D32", stats: ["spd"], specialize: false, zero: ["def"] } },
  { phrase: "無振り", shortcut: byLabel(ATTACK_SHORTCUTS, "無振り") },
  { phrase: "AS", shortcut: { label: "ASぶっぱ", stats: ["atk", "spe"], specialize: true, natureStat: "atk", zero: ["spa"] } },
  { phrase: "CS", shortcut: { label: "CSぶっぱ", stats: ["spa", "spe"], specialize: true, natureStat: "spa", zero: ["atk"] } },
  { phrase: "HB", shortcut: HB_TOKKA },
  { phrase: "HD", shortcut: HD_TOKKA },
  { phrase: "ぶっぱ", shortcut: byLabel(ATTACK_SHORTCUTS, "A特化") },
  { phrase: "最速", shortcut: { label: "最速", stats: ["spe"], specialize: true, nature: "ようき" } },
];

export function pointsAfterShortcut(current: Stats, shortcut: PointShortcut): Stats {
  const next = { ...current };
  for (const key of shortcut.stats) next[key] = MAX_AP;
  for (const key of shortcut.zero ?? []) next[key] = 0;
  return next;
}

export function natureAfterShortcut(shortcut: PointShortcut) {
  if (shortcut.nature) return shortcut.nature;
  const stat = shortcut.natureStat ?? shortcut.stats[0];
  if (!stat) return "まじめ";
  return natureForStat(stat, shortcut.specialize ? "plus" : "none");
}

export type SpokenSpread = { index: number; length: number; shortcut: PointShortcut };

/** 長い言い方を先に取る。HB特化の中の HB は拾わない。 */
export function findSpokenSpreads(text: string): SpokenSpread[] {
  const foldedText = foldVoice(text);
  const phrases = SPOKEN.map((entry) => ({ ...entry, folded: foldVoice(entry.phrase) })).sort((a, b) => b.folded.length - a.folded.length);
  const found: SpokenSpread[] = [];
  for (const { folded, shortcut } of phrases) {
    if (!folded) continue;
    let from = 0;
    while (from < foldedText.length) {
      const index = foldedText.indexOf(folded, from);
      if (index < 0) break;
      const length = folded.length;
      const overlap = found.some((hit) => index < hit.index + hit.length && index + length > hit.index);
      if (!overlap) found.push({ index, length, shortcut });
      from = index + length;
    }
  }
  found.sort((a, b) => a.index - b.index);
  return found;
}

import { DEFAULT_FIELD, type FieldState, type StatusCond } from "@/lib/battle/field";
import type { StatKey, Stats } from "@/lib/battle/types";
import { foldVoice } from "@/lib/voice/fold";

export type SpokenSpan = { index: number; length: number };

const ZERO: Stats = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

const ATTACK_HP = [100, 75, 50, 33, 25, 10, 1];
const DEFEND_HP = [100, 75, 50, 25, 1];
const BOOSTS = [0, 1, 2, 3, 4, 6, 8, 12];

/** 音声でよく使う特性の言い方。正式名は図鑑と同じ。 */
export const ABILITY_ALIASES: { canonical: string; aliases: string[] }[] = [
  { canonical: "マルチスケイル", aliases: ["マルスケ", "天鱗"] },
  { canonical: "へんげんじざい", aliases: ["変幻自在", "変幻"] },
  { canonical: "かたいツメ", aliases: ["硬い爪", "堅い爪"] },
  { canonical: "てきおうりょく", aliases: ["適応力"] },
  { canonical: "いかく", aliases: ["威嚇"] },
  { canonical: "でんきエンジン", aliases: ["電気エンジン", "エレキエンジン"] },
  { canonical: "ちくでん", aliases: ["蓄電"] },
  { canonical: "きずなへんげ", aliases: ["絆変"] },
  { canonical: "リベロ", aliases: [] },
  { canonical: "もらいび", aliases: ["もらい火"] },
];

/** 持ち物の短い言い方。DBの別名になくても拾う。 */
export const ITEM_ALIASES: { canonical: string; aliases: string[] }[] = [
  { canonical: "いのちのたま", aliases: ["命の珠", "珠"] },
  { canonical: "こだわりハチマキ", aliases: ["鉢巻", "ハチマキ"] },
  { canonical: "こだわりメガネ", aliases: ["眼鏡", "メガネ"] },
  { canonical: "こだわりスカーフ", aliases: ["スカーフ"] },
  { canonical: "とつげきチョッキ", aliases: ["チョッキ", "突撃チョッキ"] },
  { canonical: "きあいのタスキ", aliases: ["気合の襷", "タスキ", "たすき", "襷"] },
  { canonical: "オボンのみ", aliases: ["オボン"] },
  { canonical: "たべのこし", aliases: ["食べ残し"] },
];

export function explicitSide(text: string, index: number): "attacker" | "defender" | null {
  const before = foldVoice(text).slice(Math.max(0, index - 16), index);
  const has = (words: string[]) => words.some((word) => before.includes(foldVoice(word)));
  if (has(["相手", "防御側", "敵"])) return "defender";
  if (has(["自分", "攻撃側", "こちら"])) return "attacker";
  return null;
}

function overlaps(a: SpokenSpan, b: SpokenSpan) {
  return a.index < b.index + b.length && a.index + a.length > b.index;
}

function snap(value: number, options: number[]) {
  return options.reduce((best, option) => (Math.abs(option - value) < Math.abs(best - value) ? option : best));
}

type Apply = (field: FieldState, side: "attacker" | "defender") => void;

const PHRASES: { phrase: string; apply: Apply }[] = [
  { phrase: "にほんばれ", apply: (field) => { field.weather = "sun"; } },
  { phrase: "晴天", apply: (field) => { field.weather = "sun"; } },
  { phrase: "晴れ", apply: (field) => { field.weather = "sun"; } },
  { phrase: "はれ", apply: (field) => { field.weather = "sun"; } },
  { phrase: "あまごい", apply: (field) => { field.weather = "rain"; } },
  { phrase: "あめ", apply: (field) => { field.weather = "rain"; } },
  { phrase: "雨", apply: (field) => { field.weather = "rain"; } },
  { phrase: "すなあらし", apply: (field) => { field.weather = "sand"; } },
  { phrase: "砂嵐", apply: (field) => { field.weather = "sand"; } },
  { phrase: "砂", apply: (field) => { field.weather = "sand"; } },
  { phrase: "ゆきげしき", apply: (field) => { field.weather = "snow"; } },
  { phrase: "あられ", apply: (field) => { field.weather = "snow"; } },
  { phrase: "ゆき", apply: (field) => { field.weather = "snow"; } },
  { phrase: "雪", apply: (field) => { field.weather = "snow"; } },
  { phrase: "天候なし", apply: (field) => { field.weather = "none"; } },
  { phrase: "エレキフィールド", apply: (field) => { field.terrain = "electric"; } },
  { phrase: "エレキ", apply: (field) => { field.terrain = "electric"; } },
  { phrase: "グラスフィールド", apply: (field) => { field.terrain = "grassy"; } },
  { phrase: "グラス", apply: (field) => { field.terrain = "grassy"; } },
  { phrase: "サイコフィールド", apply: (field) => { field.terrain = "psychic"; } },
  { phrase: "サイコ", apply: (field) => { field.terrain = "psychic"; } },
  { phrase: "ミストフィールド", apply: (field) => { field.terrain = "misty"; } },
  { phrase: "ミスト", apply: (field) => { field.terrain = "misty"; } },
  { phrase: "フィールドなし", apply: (field) => { field.terrain = "none"; } },
  { phrase: "リフレクター", apply: (field) => { field.reflect = true; } },
  { phrase: "リフレ", apply: (field) => { field.reflect = true; } },
  { phrase: "ひかりのかべ", apply: (field) => { field.lightScreen = true; } },
  { phrase: "光の壁", apply: (field) => { field.lightScreen = true; } },
  { phrase: "物理壁", apply: (field) => { field.reflect = true; } },
  { phrase: "特殊壁", apply: (field) => { field.lightScreen = true; } },
  { phrase: "両壁", apply: (field) => { field.reflect = true; field.lightScreen = true; } },
  { phrase: "壁", apply: (field) => { field.reflect = true; field.lightScreen = true; } },
  { phrase: "状態異常なし", apply: (field, side) => setStatus(field, side, "none") },
  { phrase: "もうどく", apply: (field, side) => setStatus(field, side, "tox") },
  { phrase: "猛毒", apply: (field, side) => setStatus(field, side, "tox") },
  { phrase: "やけど", apply: (field, side) => setStatus(field, side, "brn") },
  { phrase: "火傷", apply: (field, side) => setStatus(field, side, "brn") },
  { phrase: "まひ", apply: (field, side) => setStatus(field, side, "par") },
  { phrase: "麻痺", apply: (field, side) => setStatus(field, side, "par") },
  { phrase: "どく", apply: (field, side) => setStatus(field, side, "psn") },
  { phrase: "毒", apply: (field, side) => setStatus(field, side, "psn") },
  { phrase: "ねむり", apply: (field, side) => setStatus(field, side, "slp") },
  { phrase: "眠り", apply: (field, side) => setStatus(field, side, "slp") },
  { phrase: "こおり", apply: (field, side) => setStatus(field, side, "frz") },
  { phrase: "凍結", apply: (field, side) => setStatus(field, side, "frz") },
  { phrase: "氷", apply: (field, side) => setStatus(field, side, "frz") },
  { phrase: "もらいび発動", apply: (field) => { field.flashFire = true; } },
  { phrase: "もらいび", apply: (field) => { field.flashFire = true; } },
  { phrase: "もらい火", apply: (field) => { field.flashFire = true; } },
  { phrase: "交代直後", apply: (field) => { field.foeSwitched = true; } },
  { phrase: "はりこみ", apply: (field) => { field.foeSwitched = true; } },
  { phrase: "アナライズ", apply: (field) => { field.movesLast = true; } },
  { phrase: "後攻", apply: (field) => { field.movesLast = true; } },
  { phrase: "先攻", apply: (field) => { field.movesLast = false; } },
  { phrase: "とうそうしん同性", apply: (field) => { field.rivalry = "same"; } },
  { phrase: "とうそうしん異性", apply: (field) => { field.rivalry = "opposite"; } },
  { phrase: "同性", apply: (field) => { field.rivalry = "same"; } },
  { phrase: "異性", apply: (field) => { field.rivalry = "opposite"; } },
  { phrase: "最少ヒット", apply: (field) => { field.hitsMode = "min"; } },
  { phrase: "最小ヒット", apply: (field) => { field.hitsMode = "min"; } },
  { phrase: "最大ヒット", apply: (field) => { field.hitsMode = "max"; } },
  { phrase: "最少", apply: (field) => { field.hitsMode = "min"; } },
  { phrase: "最小", apply: (field) => { field.hitsMode = "min"; } },
  { phrase: "最大", apply: (field) => { field.hitsMode = "max"; } },
  { phrase: "乱数", apply: (field) => { field.hitsMode = "range"; } },
  { phrase: "相手は持ち物なし", apply: (field) => { field.foeHasItem = false; } },
  { phrase: "相手持ち物なし", apply: (field) => { field.foeHasItem = false; } },
  { phrase: "相手の持ち物なし", apply: (field) => { field.foeHasItem = false; } },
  { phrase: "はたきおとす", apply: (field) => { field.foeHasItem = true; } },
  { phrase: "ピンチ", apply: (field, side) => setHp(field, side, 33) },
  { phrase: "もうか圏", apply: (field, side) => setHp(field, side, 33) },
  { phrase: "半分", apply: (field, side) => setHp(field, side, 50) },
];

function setStatus(field: FieldState, side: "attacker" | "defender", status: StatusCond) {
  if (side === "defender") field.foeStatus = status;
  else field.status = status;
}

function setHp(field: FieldState, side: "attacker" | "defender", percent: number) {
  if (side === "defender") field.foeHpPercent = snap(percent, DEFEND_HP);
  else field.hpPercent = snap(percent, ATTACK_HP);
}

const STAT_WORDS: [string, StatKey][] = [
  ["素早さ", "spe"],
  ["素早", "spe"],
  ["特攻", "spa"],
  ["特防", "spd"],
  ["攻撃", "atk"],
  ["防御", "def"],
  ["HP", "hp"],
  ["H", "hp"],
  ["A", "atk"],
  ["B", "def"],
  ["C", "spa"],
  ["D", "spd"],
  ["S", "spe"],
];

function escapeReg(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function foldedPattern() {
  const words = [...new Set(STAT_WORDS.map(([word]) => foldVoice(word)))].sort((a, b) => b.length - a.length);
  const statKey = new Map(STAT_WORDS.map(([word, key]) => [foldVoice(word), key]));
  const lit = (word: string) => escapeReg(foldVoice(word));
  return {
    statKey,
    stage: new RegExp(`(${words.map(escapeReg).join("|")})([+-])(\\d{1,2})`, "g"),
    hp: new RegExp(`(?:${lit("残り")})?HP(\\d{1,3})|(\\d{1,3})%`, "g"),
    faint: new RegExp(
      `${lit("おはかまいり")}(\\d)|${lit("味方")}(\\d)${lit("体")}(?:${lit("瀕死")}|${lit("ひんし")})?|${lit("瀕死")}(\\d)${lit("体")}|${lit("ひんし")}(\\d)${lit("体")}`,
      "g",
    ),
    bareFaint: new RegExp(`${lit("瀕死")}|${lit("ひんし")}`, "g"),
    hit: new RegExp(`${lit("ふんどのこぶし")}(\\d)|(\\d)${lit("回")}(?:${lit("攻撃を")})?${lit("受け")}`, "g"),
    boost: new RegExp(`${lit("アシストパワー")}\\+?(\\d{1,2})|${lit("ランク合計")}\\+?(\\d{1,2})`, "g"),
  };
}

export function parseSpokenSituation(
  raw: string,
  blocked: SpokenSpan[],
  sideOf: (index: number) => "attacker" | "defender",
): { field: FieldState; attackerStages: Stats; defenderStages: Stats } {
  const text = foldVoice(raw);
  const field: FieldState = { ...DEFAULT_FIELD };
  const attackerStages = { ...ZERO };
  const defenderStages = { ...ZERO };
  const used: SpokenSpan[] = [...blocked];

  const phrases = PHRASES.map((entry) => ({ ...entry, folded: foldVoice(entry.phrase) })).sort((a, b) => b.folded.length - a.folded.length);
  const found: { index: number; length: number; apply: Apply }[] = [];
  for (const entry of phrases) {
    if (!entry.folded) continue;
    let from = 0;
    while (from < text.length) {
      const index = text.indexOf(entry.folded, from);
      if (index < 0) break;
      const span = { index, length: entry.folded.length };
      if (!used.some((hit) => overlaps(span, hit)) && !found.some((hit) => overlaps(span, hit))) {
        found.push({ ...span, apply: entry.apply });
      }
      from = index + entry.folded.length;
    }
  }
  found.sort((a, b) => a.index - b.index);
  for (const hit of found) {
    const side = explicitSide(text, hit.index) ?? sideOf(hit.index);
    hit.apply(field, side);
    used.push(hit);
  }

  fillStages(text, used, sideOf, attackerStages, defenderStages);
  fillNumbers(text, used, sideOf, field);
  return { field, attackerStages, defenderStages };
}

function fillStages(text: string, used: SpokenSpan[], sideOf: (index: number) => "attacker" | "defender", attackerStages: Stats, defenderStages: Stats) {
  const pattern = foldedPattern();
  for (const match of text.matchAll(pattern.stage)) {
    const index = match.index ?? 0;
    const span = { index, length: match[0].length };
    if (used.some((hit) => overlaps(span, hit))) continue;
    const stat = pattern.statKey.get(match[1]);
    if (!stat) continue;
    const sign = match[2] === "-" ? -1 : 1;
    const value = Math.max(-6, Math.min(6, sign * Number(match[3])));
    const side = explicitSide(text, index) ?? sideOf(index);
    const target = side === "defender" ? defenderStages : attackerStages;
    target[stat] = value;
    used.push(span);
  }
}

function fillNumbers(text: string, used: SpokenSpan[], sideOf: (index: number) => "attacker" | "defender", field: FieldState) {
  const pattern = foldedPattern();
  for (const match of text.matchAll(pattern.hp)) {
    const index = match.index ?? 0;
    const span = { index, length: match[0].length };
    if (used.some((hit) => overlaps(span, hit))) continue;
    const percent = Number(match[1] ?? match[2]);
    if (!Number.isFinite(percent) || percent <= 0 || percent > 100) continue;
    const side = explicitSide(text, index) ?? sideOf(index);
    setHp(field, side, percent);
    used.push(span);
  }
  for (const match of text.matchAll(pattern.faint)) {
    const index = match.index ?? 0;
    const span = { index, length: match[0].length };
    if (used.some((hit) => overlaps(span, hit))) continue;
    const count = Number(match[1] ?? match[2] ?? match[3] ?? match[4] ?? 1);
    field.faintedAllies = Math.max(0, Math.min(5, count));
    used.push(span);
  }
  for (const match of text.matchAll(pattern.bareFaint)) {
    const index = match.index ?? 0;
    const span = { index, length: match[0].length };
    if (used.some((hit) => overlaps(span, hit))) continue;
    const side = explicitSide(text, index) ?? sideOf(index);
    setHp(field, side, 1);
    used.push(span);
  }
  for (const match of text.matchAll(pattern.hit)) {
    const index = match.index ?? 0;
    const span = { index, length: match[0].length };
    if (used.some((hit) => overlaps(span, hit))) continue;
    const count = Number(match[1] ?? match[2] ?? 1);
    field.timesHit = Math.max(0, Math.min(6, count));
    used.push(span);
  }
  for (const match of text.matchAll(pattern.boost)) {
    const index = match.index ?? 0;
    const span = { index, length: match[0].length };
    if (used.some((hit) => overlaps(span, hit))) continue;
    field.boostStages = snap(Number(match[1] ?? match[2]), BOOSTS);
    used.push(span);
  }
}

/** 状況そのものを表す技名。技欄より状況欄を優先して残す。 */
const SITUATION_MOVES = new Set(["おはかまいり", "ふんどのこぶし"]);

export function isSituationMove(name: string) {
  return SITUATION_MOVES.has(name) || PHRASES.some((entry) => entry.phrase === name);
}

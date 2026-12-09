import type { StatKey, Stats } from "@/lib/battle/types";

const NATURE_MAP: Record<string, { plus?: StatKey; minus?: StatKey }> = {
  がんばりや: {},
  すなお: {},
  てれや: {},
  きまぐれ: {},
  まじめ: {},
  さみしがり: { plus: "atk", minus: "def" },
  いじっぱり: { plus: "atk", minus: "spa" },
  やんちゃ: { plus: "atk", minus: "spd" },
  ゆうかん: { plus: "atk", minus: "spe" },
  ずぶとい: { plus: "def", minus: "atk" },
  わんぱく: { plus: "def", minus: "spa" },
  のうてんき: { plus: "def", minus: "spd" },
  のんき: { plus: "def", minus: "spe" },
  ひかえめ: { plus: "spa", minus: "atk" },
  おっとり: { plus: "spa", minus: "def" },
  うっかりや: { plus: "spa", minus: "spd" },
  れいせい: { plus: "spa", minus: "spe" },
  おだやか: { plus: "spd", minus: "atk" },
  おとなしい: { plus: "spd", minus: "def" },
  しんちょう: { plus: "spd", minus: "spa" },
  なまいき: { plus: "spd", minus: "spe" },
  おくびょう: { plus: "spe", minus: "atk" },
  せっかち: { plus: "spe", minus: "def" },
  ようき: { plus: "spe", minus: "spa" },
  むじゃき: { plus: "spe", minus: "spd" },
};

export function natureMultiplier(nature: string, stat: StatKey) {
  const spec = NATURE_MAP[nature] ?? {};
  if (spec.plus === stat) return 1.1;
  if (spec.minus === stat) return 0.9;
  return 1;
}

/** チャンピオンズの能力ポイント。1項目32、合計66。 */
export const MAX_AP = 32;
export const TOTAL_AP = 66;

export const STAT_SHORT: Record<StatKey, string> = {
  hp: "H",
  atk: "A",
  def: "B",
  spa: "C",
  spd: "D",
  spe: "S",
};

export const STAT_JA: Record<StatKey, string> = {
  hp: "HP",
  atk: "攻撃",
  def: "防御",
  spa: "特攻",
  spd: "特防",
  spe: "素早",
};

export function natureSpec(nature: string) {
  return NATURE_MAP[nature] ?? {};
}

/** 表示中の能力に対する性格補正。↑はその能力を上げ、↓は下げる。 */
export function natureForStat(stat: StatKey, mode: "plus" | "minus" | "none") {
  if (mode === "none" || stat === "hp") return "まじめ";
  const opposite: Partial<Record<StatKey, StatKey>> = {
    atk: "spa",
    def: "atk",
    spa: "atk",
    spd: "spa",
    spe: "atk",
  };
  const other = opposite[stat] ?? "atk";
  const plus = mode === "plus" ? stat : other;
  const minus = mode === "plus" ? other : stat;
  return NATURE_NAMES.find((name) => {
    const spec = NATURE_MAP[name];
    return spec?.plus === plus && spec?.minus === minus;
  }) ?? "まじめ";
}

export function natureLabel(nature: string) {
  const spec = natureSpec(nature);
  if (!spec.plus || !spec.minus) return `${nature}（補正なし）`;
  return `${nature}（${STAT_JA[spec.plus]}↑ ${STAT_JA[spec.minus]}↓）`;
}

/** 本編努力値（252など）が残っていても能力ポイントに直す。 */
export function toAbilityPoints(value: number) {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (value <= MAX_AP) return Math.min(MAX_AP, Math.floor(value));
  if (value >= 252) return MAX_AP;
  return Math.min(MAX_AP, Math.round(value / 8));
}

/** 1匹分。どれかが252超なら本編努力値とみなして 4→2 / 252→32 に揃える。 */
export function convertSpreadToAp(spread: Stats): Stats {
  const values = [spread.hp, spread.atk, spread.def, spread.spa, spread.spd, spread.spe];
  const fromMainSeries = values.some((v) => v > MAX_AP);
  const conv = (v: number) => {
    if (!Number.isFinite(v) || v <= 0) return 0;
    if (fromMainSeries) {
      if (v >= 252) return MAX_AP;
      if (v === 4 || v === 6) return 2;
      if (v <= MAX_AP) return Math.min(MAX_AP, Math.floor(v));
      return Math.min(MAX_AP, Math.round(v / 8));
    }
    return Math.min(MAX_AP, Math.floor(v));
  };
  return {
    hp: conv(spread.hp),
    atk: conv(spread.atk),
    def: conv(spread.def),
    spa: conv(spread.spa),
    spd: conv(spread.spd),
    spe: conv(spread.spe),
  };
}

/** 能力ランク。+1は3/2、+2は2倍、−1は2/3。 */
export function applyStatStage(stat: number, stage: number) {
  const rank = Math.max(-6, Math.min(6, Math.trunc(stage) || 0));
  if (rank === 0) return stat;
  if (rank > 0) return Math.max(1, Math.floor((stat * (2 + rank)) / 2));
  return Math.max(1, Math.floor((stat * 2) / (2 - rank)));
}

export function calcStat(base: number, _iv: number, apOrEv: number, _level: number, nature: string, stat: StatKey) {
  const ap = toAbilityPoints(apOrEv);
  if (stat === "hp") {
    if (base === 1) return 1;
    return base + 75 + ap;
  }
  return Math.floor((base + 20 + ap) * natureMultiplier(nature, stat));
}

export function calcAllStats(base: Stats, ivs: Stats, evs: Stats, nature: string, level = 50): Stats {
  return {
    hp: calcStat(base.hp, ivs.hp, evs.hp, level, nature, "hp"),
    atk: calcStat(base.atk, ivs.atk, evs.atk, level, nature, "atk"),
    def: calcStat(base.def, ivs.def, evs.def, level, nature, "def"),
    spa: calcStat(base.spa, ivs.spa, evs.spa, level, nature, "spa"),
    spd: calcStat(base.spd, ivs.spd, evs.spd, level, nature, "spd"),
    spe: calcStat(base.spe, ivs.spe, evs.spe, level, nature, "spe"),
  };
}

export const ZERO_EVS: Stats = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
export const MAX_IVS: Stats = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };

export function emptyEvs(): Stats {
  return { ...ZERO_EVS };
}

export const NATURE_NAMES = Object.keys(NATURE_MAP) as string[];

const PLUS_ORDER: StatKey[] = ["atk", "def", "spa", "spd", "spe"];

export function sortedNatures() {
  return NATURE_NAMES.slice().sort((a, b) => {
    const ia = natureSpec(a).plus ? PLUS_ORDER.indexOf(natureSpec(a).plus!) : 99;
    const ib = natureSpec(b).plus ? PLUS_ORDER.indexOf(natureSpec(b).plus!) : 99;
    return ia - ib || a.localeCompare(b, "ja");
  });
}

/** その側で上げる能力に関係する性格。補正なしはまじめだけ残す。 */
export function naturesForSide(stats: StatKey[]) {
  const relevant = new Set(stats.filter((stat): stat is Exclude<StatKey, "hp"> => stat !== "hp"));
  return sortedNatures().filter((name) => {
    const plus = natureSpec(name).plus;
    if (!plus || plus === "hp") return name === "まじめ";
    return relevant.has(plus);
  });
}

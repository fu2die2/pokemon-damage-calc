export const WEATHERS = ["none", "sun", "rain", "sand", "snow"] as const;
export type Weather = (typeof WEATHERS)[number];

export const TERRAINS = ["none", "electric", "grassy", "psychic", "misty"] as const;
export type Terrain = (typeof TERRAINS)[number];

export const STATUSES = ["none", "brn", "par", "psn", "tox", "slp", "frz"] as const;
export type StatusCond = (typeof STATUSES)[number];

export const HITS_MODES = ["typical", "min", "max", "range"] as const;
export type HitsMode = (typeof HITS_MODES)[number];

export const RIVALRY = ["none", "same", "opposite"] as const;
export type Rivalry = (typeof RIVALRY)[number];

export type FieldState = {
  weather: Weather;
  terrain: Terrain;
  faintedAllies: number;
  timesHit: number;
  hpPercent: number;
  foeHpPercent: number;
  status: StatusCond;
  foeStatus: StatusCond;
  foeHasItem: boolean;
  hitsMode: HitsMode;
  boostStages: number;
  movesLast: boolean;
  tookDamage: boolean;
  reflect: boolean;
  lightScreen: boolean;
  flashFire: boolean;
  foeSwitched: boolean;
  rivalry: Rivalry;
};

export const DEFAULT_FIELD: FieldState = {
  weather: "none",
  terrain: "none",
  faintedAllies: 0,
  timesHit: 0,
  hpPercent: 100,
  foeHpPercent: 100,
  status: "none",
  foeStatus: "none",
  foeHasItem: true,
  hitsMode: "typical",
  boostStages: 0,
  movesLast: false,
  tookDamage: false,
  reflect: false,
  lightScreen: false,
  flashFire: false,
  foeSwitched: false,
  rivalry: "none",
};

export const WEATHER_LABEL: Record<Weather, string> = {
  none: "天候なし",
  sun: "にほんばれ",
  rain: "あめ",
  sand: "すなあらし",
  snow: "ゆき",
};

export const TERRAIN_LABEL: Record<Terrain, string> = {
  none: "フィールドなし",
  electric: "エレキフィールド",
  grassy: "グラスフィールド",
  psychic: "サイコフィールド",
  misty: "ミストフィールド",
};

export const STATUS_LABEL: Record<StatusCond, string> = {
  none: "状態異常なし",
  brn: "やけど",
  par: "まひ",
  psn: "どく",
  tox: "もうどく",
  slp: "ねむり",
  frz: "こおり",
};

export const HITS_LABEL: Record<HitsMode, string> = {
  typical: "連続技は標準（2〜5は3回）",
  min: "連続技は最少ヒット",
  max: "連続技は最大ヒット",
  range: "連続技は最少〜最大",
};

export function parseField(raw: unknown): FieldState {
  const o = raw && typeof raw === "object" ? (raw as Partial<FieldState>) : {};
  const weather = WEATHERS.includes(o.weather as Weather) ? (o.weather as Weather) : "none";
  const terrain = TERRAINS.includes(o.terrain as Terrain) ? (o.terrain as Terrain) : "none";
  const foeStatus = STATUSES.includes(o.foeStatus as StatusCond) ? (o.foeStatus as StatusCond) : "none";
  const status = STATUSES.includes(o.status as StatusCond) ? (o.status as StatusCond) : "none";
  const hitsMode = HITS_MODES.includes(o.hitsMode as HitsMode) ? (o.hitsMode as HitsMode) : "typical";
  const rivalry = RIVALRY.includes(o.rivalry as Rivalry) ? (o.rivalry as Rivalry) : "none";
  return {
    weather,
    terrain,
    faintedAllies: clampInt(o.faintedAllies, 0, 5),
    timesHit: clampInt(o.timesHit, 0, 6),
    hpPercent: o.hpPercent == null ? 100 : clampInt(o.hpPercent, 1, 100),
    foeHpPercent: o.foeHpPercent == null ? 100 : clampInt(o.foeHpPercent, 1, 100),
    status,
    foeStatus,
    foeHasItem: o.foeHasItem !== false,
    hitsMode,
    boostStages: clampInt(o.boostStages, 0, 12),
    movesLast: o.movesLast === true,
    tookDamage: o.tookDamage === true,
    reflect: o.reflect === true,
    lightScreen: o.lightScreen === true,
    flashFire: o.flashFire === true,
    foeSwitched: o.foeSwitched === true,
    rivalry,
  };
}

const FIELD_KEYS = [
  "weather",
  "terrain",
  "faintedAllies",
  "timesHit",
  "hpPercent",
  "foeHpPercent",
  "status",
  "foeStatus",
  "foeHasItem",
  "hitsMode",
  "boostStages",
  "movesLast",
  "tookDamage",
  "reflect",
  "lightScreen",
  "flashFire",
  "foeSwitched",
  "rivalry",
] as const satisfies readonly (keyof FieldState)[];

export function parseFieldPatch(raw: unknown): Partial<FieldState> {
  if (!raw || typeof raw !== "object") return {};
  const parsed = parseField(raw);
  const source = raw as Record<string, unknown>;
  const patch: Partial<FieldState> = {};
  for (const key of FIELD_KEYS) {
    if (key in source) patch[key] = parsed[key] as never;
  }
  return patch;
}

export function parseMoveFields(raw: unknown): Record<string, Partial<FieldState>> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, Partial<FieldState>> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!key.includes("::") || key.length > 80) continue;
    const patch = parseFieldPatch(value);
    if (Object.keys(patch).length > 0) out[key] = patch;
  }
  return out;
}

function clampInt(n: unknown, min: number, max: number) {
  const v = typeof n === "number" ? n : Number(n);
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, Math.round(v)));
}

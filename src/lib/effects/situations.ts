import type { FieldState, Terrain } from "@/lib/battle/field";

export type MoveSituation = {
  id: string;
  label: string;
  title: string;
  group: string;
  apply: Partial<FieldState>;
};

const CLEAR: Record<string, Partial<FieldState>> = {
  weather: { weather: "none" },
  terrain: { terrain: "none" },
  fainted: { faintedAllies: 0 },
  timesHit: { timesHit: 0 },
  hp: { hpPercent: 100 },
  foeHp: { foeHpPercent: 100 },
  status: { status: "none" },
  foeStatus: { foeStatus: "none" },
  foeItem: { foeHasItem: true },
  hits: { hitsMode: "typical" },
  boost: { boostStages: 0 },
  reflect: { reflect: false },
  lightScreen: { lightScreen: false },
  order: { movesLast: false },
  flash: { flashFire: false },
  switch: { foeSwitched: false },
  rivalry: { rivalry: "none" },
};

const PINCH_TYPE: Record<string, string> = {
  もうか: "ほのお",
  げきりゅう: "みず",
  しんりょく: "くさ",
  むしのしらせ: "むし",
};

const SAND_FORCE = new Set(["いわ", "じめん", "はがね"]);

const SCREEN_BREAK = new Set(["かわらわり", "サイコファング", "レイジングブル"]);

const TERRAIN_LABEL: Record<Exclude<Terrain, "none">, string> = {
  electric: "エレキ",
  grassy: "グラス",
  psychic: "サイコ",
  misty: "ミスト",
};

const TERRAIN_TYPE: Record<Exclude<Terrain, "none">, string> = {
  electric: "でんき",
  grassy: "くさ",
  psychic: "エスパー",
  misty: "フェアリー",
};

const QUAKE = new Set(["じしん", "じならし", "マグニチュード"]);

export function moveFieldKey(attackerName: string, moveName: string) {
  return `${attackerName}::${moveName}`;
}

export function clearSituation(group: string): Partial<FieldState> {
  return CLEAR[group] ?? {};
}

export function situationActive(field: FieldState, apply: Partial<FieldState>) {
  return (Object.entries(apply) as [keyof FieldState, FieldState[keyof FieldState]][]).every(([key, value]) => field[key] === value);
}

export function moveSituations(input: {
  name: string;
  type: string;
  category?: string;
  powerRule?: string | null;
  hitsMax?: number;
  ability?: string;
  attackerTypes?: string[];
  item?: string;
  offensiveStat?: string | null;
  offensivePokemon?: string | null;
}): MoveSituation[] {
  const rule = input.powerRule || null;
  const grounded = isGrounded(input.attackerTypes ?? [], input.ability ?? "", input.item ?? "");
  const out: MoveSituation[] = [];

  addBurnAndScreens(out, input, rule);
  addWeather(out, input, rule);
  for (const terrain of ["electric", "grassy", "psychic", "misty"] as const) {
    const title = terrainTitle(terrain, input, rule, grounded);
    if (!title) continue;
    out.push({
      id: `terrain:${terrain}`,
      label: TERRAIN_LABEL[terrain],
      title,
      group: "terrain",
      apply: { terrain },
    });
  }
  addPowerRule(out, input.name, rule);
  addAbilityPower(out, input);
  if ((input.hitsMax ?? 1) > 1) {
    out.push({ id: "hits:min", label: "最少", title: "連続技を最少回数で計算", group: "hits", apply: { hitsMode: "min" } });
    out.push({ id: "hits:max", label: "最大", title: "連続技を最大回数で計算", group: "hits", apply: { hitsMode: "max" } });
  }
  return out;
}

function addBurnAndScreens(
  out: MoveSituation[],
  input: { name: string; category?: string; ability?: string; offensiveStat?: string | null; offensivePokemon?: string | null },
  rule: string | null,
) {
  const physical = input.category === "physical";
  const special = input.category === "special";
  const ignoresScreen = input.ability === "すりぬけ" || SCREEN_BREAK.has(input.name);
  const usesUserAttack = physical && input.offensivePokemon !== "target" && (!input.offensiveStat || input.offensiveStat === "atk");
  if (usesUserAttack && rule !== "facade") {
    const guts = input.ability === "こんじょう";
    out.push({
      id: "status:brn",
      label: "やけど",
      title: guts ? "こんじょうで攻撃1.5倍。やけどによる半減はない" : "物理技のダメージが半減",
      group: "status",
      apply: { status: "brn" },
    });
  }
  if (physical && !ignoresScreen) {
    out.push({ id: "screen:reflect", label: "リフレクター", title: "物理技のダメージが半減", group: "reflect", apply: { reflect: true } });
  }
  if (special && !ignoresScreen) {
    out.push({ id: "screen:light", label: "ひかりのかべ", title: "特殊技のダメージが半減", group: "lightScreen", apply: { lightScreen: true } });
  }
}

function addWeather(
  out: MoveSituation[],
  input: { name: string; type: string; category?: string; ability?: string },
  rule: string | null,
) {
  const ball = rule === "weatherball";
  const sun = sunTitle(input, rule, ball);
  const rain = rainTitle(input, rule, ball);
  if (sun) out.push({ id: "weather:sun", label: "晴れ", title: sun, group: "weather", apply: { weather: "sun" } });
  if (rain) out.push({ id: "weather:rain", label: "あめ", title: rain, group: "weather", apply: { weather: "rain" } });
  if (!ball) return;
  out.push({ id: "weather:sand", label: "すな", title: "威力2倍", group: "weather", apply: { weather: "sand" } });
  out.push({ id: "weather:snow", label: "ゆき", title: "威力2倍", group: "weather", apply: { weather: "snow" } });
}

function sunTitle(input: { name: string; type: string; category?: string; ability?: string }, rule: string | null, ball: boolean) {
  const parts: string[] = [];
  if (ball) parts.push("威力2倍");
  if (input.type === "ほのお" || input.name === "ハイドロスチーム") parts.push("威力1.5倍");
  else if (input.type === "みず") parts.push("威力0.5倍");
  if (rule === "solarhalf") parts.push("ソーラー系は減衰しない");
  if (input.ability === "サンパワー" && input.category === "special") parts.push("特攻1.5倍");
  return unique(parts).join("、");
}

function rainTitle(input: { type: string }, rule: string | null, ball: boolean) {
  const parts: string[] = [];
  if (ball) parts.push("威力2倍");
  if (input.type === "みず") parts.push("威力1.5倍");
  else if (input.type === "ほのお" || rule === "solarhalf") parts.push("威力0.5倍");
  return unique(parts).join("、");
}

function terrainTitle(
  terrain: Exclude<Terrain, "none">,
  input: { name: string; type: string },
  rule: string | null,
  grounded: boolean,
) {
  const parts: string[] = [];
  if (grounded && input.type === TERRAIN_TYPE[terrain] && terrain !== "misty") parts.push("威力1.3倍");
  if (rule === "expandingforce" && terrain === "psychic" && grounded) parts.push("威力1.5倍");
  if (rule === "mistyexplosion" && terrain === "misty" && grounded) parts.push("威力1.5倍");
  if (rule === "psyblade" && terrain === "electric") parts.push("威力1.5倍");
  if (rule === "risingvoltage" && terrain === "electric") parts.push("接地している相手に威力2倍");
  if (rule === "terrainpulse" && grounded) parts.push("威力2倍");
  if (rule === "steelroller") parts.push("フィールドがあると当たる");
  if (terrain === "grassy" && QUAKE.has(input.name)) parts.push("威力0.5倍");
  return unique(parts).join("、");
}

function addPowerRule(out: MoveSituation[], name: string, rule: string | null) {
  if (rule === "lastrespects") {
    for (let n = 1; n <= 5; n += 1) {
      out.push({ id: `fainted:${n}`, label: `瀕死${n}`, title: `威力${50 + 50 * n}`, group: "fainted", apply: { faintedAllies: n } });
    }
  }
  if (rule === "ragefist") {
    for (let n = 1; n <= 6; n += 1) {
      out.push({ id: `hit:${n}`, label: `被弾${n}`, title: `威力${Math.min(350, 50 + 50 * n)}`, group: "timesHit", apply: { timesHit: n } });
    }
  }
  if (rule === "knockoff") {
    out.push({ id: "item:yes", label: "持ち物あり", title: "威力1.5倍", group: "foeItem", apply: { foeHasItem: true } });
    out.push({ id: "item:no", label: "持ち物なし", title: "等倍", group: "foeItem", apply: { foeHasItem: false } });
  }
  if (rule === "brine") {
    out.push({ id: "foe-hp:50", label: "相手HP半分", title: "威力2倍", group: "foeHp", apply: { foeHpPercent: 50 } });
  }
  if (rule === "venoshock") {
    out.push({ id: "foe-status:psn", label: "どく", title: "威力2倍", group: "foeStatus", apply: { foeStatus: "psn" } });
  }
  if (rule === "hex") {
    out.push({ id: "foe-status:any", label: "状態異常", title: "威力2倍", group: "foeStatus", apply: { foeStatus: "psn" } });
  }
  if (rule === "facade") {
    out.push({ id: "status:brn", label: "状態異常", title: "威力2倍", group: "status", apply: { status: "brn" } });
  }
  if (rule === "eruption" || rule === "flail" || rule === "finalgambit") {
    for (const n of [50, 25, 1]) {
      out.push({ id: `hp:${n}`, label: `HP${n}%`, title: "自分の残りHPで威力が変わる", group: "hp", apply: { hpPercent: n } });
    }
  }
  if (rule === "crushgrip" || rule === "hardpress" || rule === "superfang") {
    for (const n of [50, 25, 1]) {
      out.push({ id: `foe-hp:${n}`, label: `相手${n}%`, title: "相手の残りHPで威力が変わる", group: "foeHp", apply: { foeHpPercent: n } });
    }
  }
  if (rule === "storedpower" || rule === "punishment") {
    for (const n of [1, 2, 3, 6]) {
      out.push({ id: `boost:${n}`, label: `ランク+${n}`, title: "能力ランクの合計で威力が変わる", group: "boost", apply: { boostStages: n } });
    }
  }
  if (name === "ハイドロスチーム" && !out.some((item) => item.id === "weather:sun")) {
    out.push({ id: "weather:sun", label: "晴れ", title: "威力1.5倍", group: "weather", apply: { weather: "sun" } });
  }
}

function addAbilityPower(
  out: MoveSituation[],
  input: { name: string; type: string; ability?: string },
) {
  const ability = input.ability ?? "";
  const pinch = PINCH_TYPE[ability];
  if (pinch && input.type === pinch && !out.some((item) => item.id === "hp:33")) {
    out.push({
      id: "hp:33",
      label: "HP1/3",
      title: `${ability}でこうげき・とくこうが1.5倍`,
      group: "hp",
      apply: { hpPercent: 33 },
    });
  }
  if (ability === "もらいび" && input.type === "ほのお") {
    out.push({
      id: "flash:on",
      label: "もらいび",
      title: "ほのお技を受けたあと、ほのおの威力が1.5倍",
      group: "flash",
      apply: { flashFire: true },
    });
  }
  if (ability === "すなのちから" && SAND_FORCE.has(input.type) && !out.some((item) => item.id === "weather:sand")) {
    out.push({
      id: "weather:sand",
      label: "すな",
      title: "すなのちからで威力1.3倍",
      group: "weather",
      apply: { weather: "sand" },
    });
  }
  if (ability === "そうだいしょう" && !out.some((item) => item.group === "fainted")) {
    for (let n = 1; n <= 5; n += 1) {
      out.push({
        id: `fainted:${n}`,
        label: `瀕死${n}`,
        title: `そうだいしょうで威力${(1 + 0.1 * n).toFixed(1)}倍`,
        group: "fainted",
        apply: { faintedAllies: n },
      });
    }
  }
  if (ability === "はりこみ") {
    out.push({
      id: "switch:in",
      label: "交代",
      title: "はりこみでダメージ2倍",
      group: "switch",
      apply: { foeSwitched: true },
    });
  }
  if (ability === "とうそうしん") {
    out.push({
      id: "rivalry:same",
      label: "同性",
      title: "とうそうしんでこうげき・とくこうが1.25倍",
      group: "rivalry",
      apply: { rivalry: "same" },
    });
    out.push({
      id: "rivalry:opposite",
      label: "異性",
      title: "とうそうしんでこうげき・とくこうが0.75倍",
      group: "rivalry",
      apply: { rivalry: "opposite" },
    });
  }
  if (ability === "アナライズ" && !out.some((item) => item.id === "order:last")) {
    out.push({
      id: "order:last",
      label: "後攻",
      title: "アナライズで威力1.3倍",
      group: "order",
      apply: { movesLast: true },
    });
  }
}

function isGrounded(types: string[], ability: string, item: string) {
  if (item === "くろいてっきゅう") return true;
  if (types.includes("ひこう")) return false;
  if (ability === "ふゆう") return false;
  if (item === "ふうせん") return false;
  return true;
}

function unique(parts: string[]) {
  return parts.filter((part, index) => part && parts.indexOf(part) === index);
}

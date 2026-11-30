import effects from "@/data/ability-effects.json";

export type AbilityEffect = {
  rule: string;
  effectJa: string;
};

const FILE = effects as Record<string, AbilityEffect>;
let TABLE: Record<string, AbilityEffect> = { ...FILE };

const EMPTY: AbilityEffect = { rule: "", effectJa: "" };

const CHOICE_ORDER = [
  "マルチスケイル",
  "ファントムガード",
  "もふもふ",
  "はどうのぼうご",
  "ファーコート",
  "フィルター",
  "ハードロック",
  "プリズムアーマー",
  "あついしぼう",
  "たいねつ",
  "すいほう",
  "きよめのしお",
  "かんそうはだ",
  "もらいび",
  "ちょすい",
  "よびみず",
  "そうしょく",
  "どしょく",
  "ちくでん",
  "ひらいしん",
  "でんきエンジン",
  "ふゆう",
  "ふしぎなまもり",
  "ぼうだん",
  "ぼうおん",
  "パンクロック",
  "ばけのかわ",
];

export function getAbilityEffect(name?: string): AbilityEffect {
  return (name && TABLE[name]) || EMPTY;
}

export function overlayAbilityEffects(rows: Array<{ nameJa: string; rule?: string | null; effectJa?: string | null }>) {
  const next = { ...TABLE };
  for (const row of rows) {
    const prev = next[row.nameJa] ?? EMPTY;
    next[row.nameJa] = {
      rule: row.rule || prev.rule,
      effectJa: row.effectJa || prev.effectJa,
    };
  }
  TABLE = next;
}

export function defensiveAbilityChoices(owned: string[]) {
  const have = new Set(owned);
  return CHOICE_ORDER.filter((name) => have.has(name)).map((name) => ({
    name,
    effectJa: getAbilityEffect(name).effectJa,
  }));
}

/** ポケモン徹底攻略（チャンピオンズ）の効果で、この計算のダメージが変わる持ち物。 */

export type ItemSide = "attack" | "defense" | "both";

export type DamageItem = {
  slug: string;
  nameJa: string;
  aliases: string[];
  effect: string;
  side: ItemSide;
};

const typeItem = (slug: string, nameJa: string, type: string, aliases: string[] = []): DamageItem => ({
  slug,
  nameJa,
  aliases,
  effect: `持たせると、${type}タイプの技の威力が1.2倍になる。`,
  side: "attack",
});

const resistBerry = (slug: string, nameJa: string, type: string, superOnly: boolean): DamageItem => ({
  slug,
  nameJa,
  aliases: [],
  effect: superOnly
    ? `持たせると、${type}タイプの効果抜群のダメージを1度だけ半分にする。`
    : `持たせると、${type}タイプの技の受けるダメージを1度だけ半分にする。`,
  side: "defense",
});

export const DAMAGE_ITEMS: DamageItem[] = [
  { slug: "life-orb", nameJa: "いのちのたま", aliases: ["珠", "命の珠"], effect: "持たせると、技の威力が1.3倍になる。ただし、攻撃後に自分のHPが最大HPの1/10だけ減る。", side: "attack" },
  { slug: "choice-band", nameJa: "こだわりハチマキ", aliases: ["鉢巻", "ハチマキ"], effect: "持たせると、同じ技しか出せなくなるが、攻撃が1.5倍になる。", side: "attack" },
  { slug: "choice-specs", nameJa: "こだわりメガネ", aliases: ["眼鏡", "メガネ"], effect: "持たせると、同じ技しか出せなくなるが、特攻が1.5倍になる。", side: "attack" },
  { slug: "expert-belt", nameJa: "たつじんのおび", aliases: ["達人の帯"], effect: "持たせると、効果抜群の技を使った時にダメージが1.2倍になる。", side: "attack" },
  { slug: "muscle-band", nameJa: "ちからのハチマキ", aliases: [], effect: "持たせると、物理技の威力が1.1倍になる。", side: "attack" },
  { slug: "wise-glasses", nameJa: "ものしりメガネ", aliases: [], effect: "持たせると、特殊技の威力が1.1倍になる。", side: "attack" },
  { slug: "normal-gem", nameJa: "ノーマルジュエル", aliases: [], effect: "持たせると、ノーマルタイプの技を使った時に威力が1.3倍になる。1度使用するとなくなる。", side: "attack" },
  { slug: "light-ball", nameJa: "でんきだま", aliases: [], effect: "ピカチュウに持たせると、攻撃と特攻がそれぞれ2倍になる。", side: "attack" },
  typeItem("charcoal", "もくたん", "ほのお"),
  typeItem("mystic-water", "しんぴのしずく", "みず"),
  typeItem("magnet", "じしゃく", "でんき"),
  typeItem("miracle-seed", "きせきのタネ", "くさ"),
  typeItem("never-melt-ice", "とけないこおり", "こおり"),
  typeItem("black-belt", "くろおび", "かくとう"),
  typeItem("poison-barb", "どくバリ", "どく"),
  typeItem("soft-sand", "やわらかいすな", "じめん"),
  typeItem("sharp-beak", "するどいくちばし", "ひこう"),
  typeItem("twisted-spoon", "まがったスプーン", "エスパー"),
  typeItem("silver-powder", "ぎんのこな", "むし"),
  typeItem("hard-stone", "かたいいし", "いわ"),
  typeItem("spell-tag", "のろいのおふだ", "ゴースト"),
  typeItem("dragon-fang", "りゅうのキバ", "ドラゴン"),
  typeItem("black-glasses", "くろいメガネ", "あく"),
  typeItem("metal-coat", "メタルコート", "はがね"),
  typeItem("fairy-feather", "ようせいのハネ", "フェアリー"),
  typeItem("silk-scarf", "シルクのスカーフ", "ノーマル"),
  { slug: "assault-vest", nameJa: "とつげきチョッキ", aliases: ["チョッキ"], effect: "持たせると、特防が1.5倍になる。変化技は出せない。", side: "defense" },
  { slug: "iron-ball", nameJa: "くろいてっきゅう", aliases: [], effect: "持たせると、素早さが半分になる。地面に接地し、ひこうやふゆうでもじめん技を受ける。", side: "both" },
  { slug: "air-balloon", nameJa: "ふうせん", aliases: [], effect: "持たせると、ふゆう状態になりじめん技が当たらなくなる。攻撃を受けると効果がなくなる。", side: "both" },
  resistBerry("occa", "オッカのみ", "ほのお", true),
  resistBerry("passho", "イトケのみ", "みず", true),
  resistBerry("wacan", "ソクノのみ", "でんき", true),
  resistBerry("rindo", "リンドのみ", "くさ", true),
  resistBerry("yache", "ヤチェのみ", "こおり", true),
  resistBerry("chople", "ヨロギのみ", "かくとう", true),
  resistBerry("kebia", "ビアーのみ", "どく", true),
  resistBerry("shuca", "シュカのみ", "じめん", true),
  resistBerry("coba", "バコウのみ", "ひこう", true),
  resistBerry("payapa", "ウタンのみ", "エスパー", true),
  resistBerry("tanga", "タンガのみ", "むし", true),
  resistBerry("charti", "ヨプのみ", "いわ", true),
  resistBerry("kasib", "カシブのみ", "ゴースト", true),
  resistBerry("haban", "ハバンのみ", "ドラゴン", true),
  resistBerry("colbur", "ナモのみ", "あく", true),
  resistBerry("babiri", "リリバのみ", "はがね", true),
  resistBerry("chilan", "ホズのみ", "ノーマル", false),
  resistBerry("roseli", "ロゼルのみ", "フェアリー", true),
];

export const TYPE_BOOST_ITEMS: Record<string, string> = Object.fromEntries(
  DAMAGE_ITEMS.filter((item) => item.effect.includes("タイプの技の威力が1.2倍")).map((item) => {
    const type = item.effect.match(/、(.+)タイプの技の威力が1.2倍/)?.[1] ?? "";
    return [item.nameJa, type];
  }),
);

export const RESIST_BERRIES: Record<string, { type: string; onlySuper: boolean }> = {
  オッカのみ: { type: "ほのお", onlySuper: true },
  イトケのみ: { type: "みず", onlySuper: true },
  ソクノのみ: { type: "でんき", onlySuper: true },
  リンドのみ: { type: "くさ", onlySuper: true },
  ヤチェのみ: { type: "こおり", onlySuper: true },
  ヨロギのみ: { type: "かくとう", onlySuper: true },
  ビアーのみ: { type: "どく", onlySuper: true },
  シュカのみ: { type: "じめん", onlySuper: true },
  バコウのみ: { type: "ひこう", onlySuper: true },
  ウタンのみ: { type: "エスパー", onlySuper: true },
  タンガのみ: { type: "むし", onlySuper: true },
  ヨプのみ: { type: "いわ", onlySuper: true },
  カシブのみ: { type: "ゴースト", onlySuper: true },
  ハバンのみ: { type: "ドラゴン", onlySuper: true },
  ナモのみ: { type: "あく", onlySuper: true },
  リリバのみ: { type: "はがね", onlySuper: true },
  ホズのみ: { type: "ノーマル", onlySuper: false },
  ロゼルのみ: { type: "フェアリー", onlySuper: true },
};

export function damageItemNames(side: "attack" | "defense") {
  return new Set(DAMAGE_ITEMS.filter((item) => item.side === side || item.side === "both").map((item) => item.nameJa));
}

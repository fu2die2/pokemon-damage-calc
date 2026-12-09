import { PrismaClient } from "@prisma/client";
import champions from "../src/data/champions-pokemon.json";
import championsMoves from "../src/data/champions-moves.json";
import { DAMAGE_ITEMS } from "../src/lib/effects/items";
import { moveEffectFields } from "../src/lib/effects/record";

const prisma = new PrismaClient();

type Champ = {
  slug: string;
  dexNo: number;
  nameJa: string;
  nameEn: string;
  aliases: string[];
  types: string[];
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
  abilities: string[];
  learnset?: string[];
  imageUrl: string;
  pokemonComUrl: string;
};

const pokemon = champions as Champ[];

const moves = championsMoves as Array<{
  slug: string;
  nameJa: string;
  aliases: string[];
  type: string;
  category: string;
  power: number;
  accuracy: number;
}>;

const items = [
  ...DAMAGE_ITEMS.map(({ slug, nameJa, aliases, effect }) => ({ slug, nameJa, aliases, effect })),
  { slug: "focus-sash", nameJa: "きあいのタスキ", aliases: ["襷", "たすき"], effect: "持たせると、HPが最大の時、ひんしになるダメージを受けても必ず1残る。1度使うとなくなる。" },
  { slug: "sitrus", nameJa: "オボンのみ", aliases: ["オボン"], effect: "持たせると、HPが半分以下になった時に最大HPの1/4回復する。" },
  { slug: "leftovers", nameJa: "たべのこし", aliases: ["食べ残し"], effect: "持たせると、毎ターンHPが最大HPの1/16ずつ回復する。" },
  { slug: "clear-amulet", nameJa: "クリアチャーム", aliases: [], effect: "持たせると、自分の能力ランクが下がらなくなる。" },
  { slug: "mega-stone", nameJa: "メガストーン", aliases: ["メガ"], effect: "対応するポケモンをメガシンカさせる。" },
];

const natures = [
  { nameJa: "がんばりや", plus: "", minus: "" },
  { nameJa: "すなお", plus: "", minus: "" },
  { nameJa: "てれや", plus: "", minus: "" },
  { nameJa: "きまぐれ", plus: "", minus: "" },
  { nameJa: "まじめ", plus: "", minus: "" },
  { nameJa: "さみしがり", plus: "atk", minus: "def" },
  { nameJa: "いじっぱり", plus: "atk", minus: "spa" },
  { nameJa: "やんちゃ", plus: "atk", minus: "spd" },
  { nameJa: "ゆうかん", plus: "atk", minus: "spe" },
  { nameJa: "ずぶとい", plus: "def", minus: "atk" },
  { nameJa: "わんぱく", plus: "def", minus: "spa" },
  { nameJa: "のうてんき", plus: "def", minus: "spd" },
  { nameJa: "のんき", plus: "def", minus: "spe" },
  { nameJa: "ひかえめ", plus: "spa", minus: "atk" },
  { nameJa: "おっとり", plus: "spa", minus: "def" },
  { nameJa: "うっかりや", plus: "spa", minus: "spd" },
  { nameJa: "れいせい", plus: "spa", minus: "spe" },
  { nameJa: "おだやか", plus: "spd", minus: "atk" },
  { nameJa: "おとなしい", plus: "spd", minus: "def" },
  { nameJa: "しんちょう", plus: "spd", minus: "spa" },
  { nameJa: "なまいき", plus: "spd", minus: "spe" },
  { nameJa: "おくびょう", plus: "spe", minus: "atk" },
  { nameJa: "せっかち", plus: "spe", minus: "def" },
  { nameJa: "ようき", plus: "spe", minus: "spa" },
  { nameJa: "むじゃき", plus: "spe", minus: "spd" },
];

const spreads = [
  { nameJa: "無振り", aliases: ["0振り", "無補正"], description: "能力ポイント0", hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0, natureHint: "まじめ" },
  { nameJa: "H32", aliases: ["H振り", "H252"], description: "HP32", hp: 32, atk: 0, def: 0, spa: 0, spd: 0, spe: 0, natureHint: "まじめ" },
  { nameJa: "HB特化", aliases: ["HB", "物理受け"], description: "H32 B32 残り2 わんぱく想定", hp: 32, atk: 0, def: 32, spa: 0, spd: 2, spe: 0, natureHint: "わんぱく" },
  { nameJa: "HD特化", aliases: ["HD", "特殊受け"], description: "H32 D32 残り2 しんちょう想定", hp: 32, atk: 0, def: 2, spa: 0, spd: 32, spe: 0, natureHint: "しんちょう" },
  { nameJa: "ASぶっぱ", aliases: ["AS", "Aぶっぱ"], description: "A32 S32 残り2", hp: 2, atk: 32, def: 0, spa: 0, spd: 0, spe: 32, natureHint: "いじっぱり" },
  { nameJa: "最速AS", aliases: ["最速"], description: "ようき A32 S32 残り2", hp: 2, atk: 32, def: 0, spa: 0, spd: 0, spe: 32, natureHint: "ようき" },
  { nameJa: "CSぶっぱ", aliases: ["CS", "Cぶっぱ"], description: "C32 S32 残り2", hp: 2, atk: 0, def: 0, spa: 32, spd: 0, spe: 32, natureHint: "ひかえめ" },
  { nameJa: "最速CS", aliases: ["最速特殊"], description: "おくびょう C32 S32 残り2", hp: 2, atk: 0, def: 0, spa: 32, spd: 0, spe: 32, natureHint: "おくびょう" },
  { nameJa: "HAB振り", aliases: ["HAB"], description: "H32 A32 残り2", hp: 32, atk: 32, def: 2, spa: 0, spd: 0, spe: 0, natureHint: "いじっぱり" },
  { nameJa: "HBD振り", aliases: ["HBD", "両受け"], description: "H32 B16 D16 残り2", hp: 32, atk: 0, def: 16, spa: 0, spd: 16, spe: 2, natureHint: "まじめ" },
  { nameJa: "準速", aliases: ["準速S252", "準速S32"], description: "S32・性格補正なし", hp: 2, atk: 32, def: 0, spa: 0, spd: 0, spe: 32, natureHint: "いじっぱり" },
];

const terms = [
  { term: "能力ポイント", aliases: ["努力値", "EV", "振り"], meaning: "ステータスに振るポイント。1項目32、合計66まで。性格補正なしなら1ポイントで実数値+1。", category: "status" },
  { term: "個体値", aliases: ["IV", "個体"], meaning: "チャンピオンズでは31固定。", category: "status" },
  { term: "種族値", aliases: ["BS"], meaning: "そのポケモン固有の基礎ステータス。", category: "status" },
  { term: "実数値", aliases: ["実数"], meaning: "Lv.50・個体値31・能力ポイント・性格を反映した実際の数値。HPは種族値+75+ポイント。", category: "status" },
  { term: "性格補正", aliases: ["性格"], meaning: "1つの能力を1.1倍、別の1つを0.9倍にする。最後に切り捨て。", category: "status" },
  { term: "ぶっぱ", aliases: ["252振り", "32振り"], meaning: "主要2項目に32ずつ、残り2を振る配分。", category: "spread" },
  { term: "最速", aliases: ["ようき最速", "おくびょう最速"], meaning: "素早さに性格補正＋能力ポイント32。", category: "spread" },
  { term: "準速", aliases: [], meaning: "S32だが性格補正は素早さ以外。", category: "spread" },
  { term: "HB", aliases: ["物理受け"], meaning: "HPと防御に振った耐久配分。", category: "spread" },
  { term: "HD", aliases: ["特殊受け"], meaning: "HPと特防に振った耐久配分。", category: "spread" },
  { term: "AS", aliases: [], meaning: "攻撃と素早さ。", category: "spread" },
  { term: "CS", aliases: [], meaning: "特攻と素早さ。", category: "spread" },
  { term: "一致", aliases: ["STAB", "タイプ一致"], meaning: "技タイプが自分のタイプと同じで火力1.5倍。", category: "damage" },
  { term: "弱点", aliases: ["ばつぐん", "2倍"], meaning: "タイプ相性でダメージ2倍以上。", category: "damage" },
  { term: "半減", aliases: ["いまひとつ"], meaning: "タイプ相性でダメージ0.5倍。", category: "damage" },
  { term: "無効", aliases: ["効果なし"], meaning: "タイプ相性でダメージ0。", category: "damage" },
  { term: "確定1発", aliases: ["確1"], meaning: "乱数最小でも相手を倒せる。", category: "damage" },
  { term: "乱数1発", aliases: ["乱1"], meaning: "乱数次第で1発で倒せる。", category: "damage" },
  { term: "確定2発", aliases: ["確2"], meaning: "2発で確実に倒せる。", category: "damage" },
  { term: "乱数2発", aliases: ["乱2"], meaning: "2発目が乱数。", category: "damage" },
  { term: "火力", aliases: [], meaning: "与ダメージの大きさ。", category: "damage" },
  { term: "耐久", aliases: ["物理耐久", "特殊耐久"], meaning: "被ダメージの耐性。", category: "damage" },
  { term: "珠", aliases: ["いのちのたま"], meaning: "火力1.3倍の持ち物。", category: "item" },
  { term: "襷", aliases: ["きあいのタスキ", "たすき"], meaning: "満タンなら一撃耐える持ち物。", category: "item" },
  { term: "チョッキ", aliases: ["とつげきチョッキ"], meaning: "特防1.5倍。変化技は出せない。", category: "item" },
  { term: "眼鏡", aliases: ["こだわりメガネ"], meaning: "特攻1.5倍。技が固定される。", category: "item" },
  { term: "鉢巻", aliases: ["こだわりハチマキ"], meaning: "攻撃1.5倍。技が固定される。", category: "item" },
  { term: "メガシンカ", aliases: ["メガ"], meaning: "メガストーンで1試合1回メガシンカできる。", category: "gimmick" },
  { term: "選出", aliases: ["選出画面", "チームプレビュー"], meaning: "対戦開始前に見せ合う6体。ここから先発を決める。", category: "match" },
];

async function main() {
  if (pokemon.length === 0) {
    throw new Error("champions-pokemon.json が空です。npm run champions:fetch を先に実行してください");
  }

  await prisma.previewJob.deleteMany();
  await prisma.partyMember.deleteMany();
  await prisma.party.deleteMany();
  await prisma.term.deleteMany();
  await prisma.evSpread.deleteMany();
  await prisma.nature.deleteMany();
  await prisma.item.deleteMany();
  await prisma.move.deleteMany();
  await prisma.pokemon.deleteMany();

  for (const row of pokemon) {
    await prisma.pokemon.create({ data: row });
  }
  for (const row of moves) {
    await prisma.move.create({ data: { ...row, ...moveEffectFields(row.nameJa) } });
  }
  for (const row of items) {
    await prisma.item.create({ data: row });
  }
  for (const row of natures) {
    await prisma.nature.create({ data: row });
  }
  for (const row of spreads) {
    await prisma.evSpread.create({ data: row });
  }
  for (const row of terms) {
    await prisma.term.create({ data: row });
  }

  const party = await prisma.party.create({ data: { name: "メインパーティ" } });
  const dragonite = await prisma.pokemon.findUniqueOrThrow({ where: { slug: "dragonite" } });
  const garchomp = await prisma.pokemon.findUniqueOrThrow({ where: { slug: "garchomp" } });
  const dragapult = await prisma.pokemon.findUniqueOrThrow({ where: { slug: "dragapult" } });
  const gholdengo = await prisma.pokemon.findUniqueOrThrow({ where: { slug: "gholdengo" } });
  const incineroar = await prisma.pokemon.findUniqueOrThrow({ where: { slug: "incineroar" } });
  const toxapex = await prisma.pokemon.findUniqueOrThrow({ where: { slug: "toxapex" } });

  await prisma.partyMember.createMany({
    data: [
      { partyId: party.id, slot: 0, pokemonId: dragonite.id, item: "いのちのたま", ability: dragonite.abilities[0] ?? "", nature: "いじっぱり", atkEv: 32, speEv: 32, hpEv: 2, moves: ["げきりん", "じしん", "アイアンヘッド", "とんぼがえり"] },
      { partyId: party.id, slot: 1, pokemonId: garchomp.id, item: "きあいのタスキ", ability: garchomp.abilities[0] ?? "", nature: "ようき", atkEv: 32, speEv: 32, hpEv: 2, moves: ["じしん", "げきりん", "ストーンエッジ", "とんぼがえり"] },
      { partyId: party.id, slot: 2, pokemonId: dragapult.id, item: "いのちのたま", ability: dragapult.abilities[0] ?? "", nature: "ようき", atkEv: 32, speEv: 32, hpEv: 2, moves: ["ドラゴンアロー", "ふいうち", "とんぼがえり", "かみくだく"] },
      { partyId: party.id, slot: 3, pokemonId: gholdengo.id, item: "こだわりメガネ", ability: gholdengo.abilities[0] ?? "", nature: "ひかえめ", spaEv: 32, speEv: 32, hpEv: 2, moves: ["ゴールドラッシュ", "シャドーボール", "10まんボルト", "きあいだま"] },
      { partyId: party.id, slot: 4, pokemonId: incineroar.id, item: "とつげきチョッキ", ability: incineroar.abilities[1] ?? incineroar.abilities[0] ?? "", nature: "しんちょう", hpEv: 32, spdEv: 32, atkEv: 2, moves: ["フレアドライブ", "かみくだく", "はたきおとす", "とんぼがえり"] },
      { partyId: party.id, slot: 5, pokemonId: toxapex.id, item: "くろいヘドロ", ability: toxapex.abilities[0] ?? "", nature: "ずぶとい", hpEv: 32, defEv: 32, spdEv: 2, moves: ["ねっとう", "ヘドロばくだん", "じしん", "はたきおとす"] },
    ],
  });

  console.log(`seeded ${pokemon.length} Champions pokemon, ${moves.length} moves`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { PrismaClient } from "@prisma/client";
import { DAMAGE_ITEMS } from "../src/lib/item-effects";

const prisma = new PrismaClient();

const kept = [
  { slug: "focus-sash", nameJa: "きあいのタスキ", aliases: ["襷", "たすき"], effect: "持たせると、HPが最大の時、ひんしになるダメージを受けても必ず1残る。1度使うとなくなる。" },
  { slug: "sitrus", nameJa: "オボンのみ", aliases: ["オボン"], effect: "持たせると、HPが半分以下になった時に最大HPの1/4回復する。" },
  { slug: "leftovers", nameJa: "たべのこし", aliases: ["食べ残し"], effect: "持たせると、毎ターンHPが最大HPの1/16ずつ回復する。" },
  { slug: "clear-amulet", nameJa: "クリアチャーム", aliases: [], effect: "持たせると、自分の能力ランクが下がらなくなる。" },
  { slug: "mega-stone", nameJa: "メガストーン", aliases: ["メガ"], effect: "対応するポケモンをメガシンカさせる。" },
];

async function main() {
  const rows = [...DAMAGE_ITEMS.map(({ slug, nameJa, aliases, effect }) => ({ slug, nameJa, aliases, effect })), ...kept];
  for (const row of rows) {
    await prisma.item.upsert({
      where: { slug: row.slug },
      update: { nameJa: row.nameJa, aliases: row.aliases, effect: row.effect },
      create: row,
    });
  }
  console.log(`items=${rows.length} damage=${DAMAGE_ITEMS.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

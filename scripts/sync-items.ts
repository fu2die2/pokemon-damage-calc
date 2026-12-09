import { PrismaClient } from "@prisma/client";
import { resolveDatabaseUrl } from "../src/lib/db/url";
import { HELD_ITEMS } from "../src/lib/pokemon/held-items";
import { DAMAGE_ITEMS } from "../src/lib/effects/items";

const prisma = new PrismaClient({ datasources: { db: { url: resolveDatabaseUrl() } } });

async function main() {
  const rows = [
    ...DAMAGE_ITEMS.map(({ slug, nameJa, aliases, effect }) => ({ slug, nameJa, aliases, effect })),
    ...HELD_ITEMS,
  ];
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

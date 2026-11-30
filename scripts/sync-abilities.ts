import { PrismaClient } from "@prisma/client";
import effects from "../src/data/ability-effects.json";

const prisma = new PrismaClient();
const TABLE = effects as Record<string, { rule: string; effectJa: string }>;

async function main() {
  let count = 0;
  for (const [nameJa, row] of Object.entries(TABLE)) {
    await prisma.ability.upsert({
      where: { nameJa },
      update: { effectJa: row.effectJa, rule: row.rule },
      create: { nameJa, effectJa: row.effectJa, rule: row.rule },
    });
    count += 1;
  }
  console.log(`abilities=${count}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

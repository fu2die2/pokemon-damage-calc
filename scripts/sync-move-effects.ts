import { PrismaClient } from "@prisma/client";
import { moveEffectFields } from "../src/lib/effects/record";

const prisma = new PrismaClient();

async function main() {
  const moves = await prisma.move.findMany({ select: { id: true, nameJa: true } });
  let updated = 0;
  for (const move of moves) {
    const fields = moveEffectFields(move.nameJa);
    await prisma.move.update({ where: { id: move.id }, data: fields });
    if (fields.effectJa || fields.hitsMax > 1 || fields.powerRule) updated += 1;
  }
  console.log(`moves=${moves.length} withEffects=${updated}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

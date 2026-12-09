/**
 * 図鑑JSONにあるポケモンを slug で追加・更新する。パーティは触らない。
 * 空のデータベースでは prepare-db が seed を使う。
 */
import { PrismaClient } from "@prisma/client";
import champions from "../src/data/champions-pokemon.json";
import effects from "../src/data/ability-effects.json";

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

const RETIRED = ["tatsugiri-mega"];
const ABILITY_NOTES = ["とくじょう", "きずなへんげ"] as const;

export async function syncPokemonCatalog(prisma: PrismaClient) {
  const rows = champions as Champ[];
  let created = 0;
  for (const row of rows) {
    const data = {
      dexNo: row.dexNo,
      nameJa: row.nameJa,
      nameEn: row.nameEn,
      aliases: row.aliases,
      types: row.types,
      hp: row.hp,
      atk: row.atk,
      def: row.def,
      spa: row.spa,
      spd: row.spd,
      spe: row.spe,
      abilities: row.abilities,
      learnset: row.learnset ?? [],
      imageUrl: row.imageUrl ?? "",
      pokemonComUrl: row.pokemonComUrl ?? "",
    };
    const existing = await prisma.pokemon.findUnique({ where: { slug: row.slug }, select: { id: true } });
    if (existing) await prisma.pokemon.update({ where: { slug: row.slug }, data });
    else {
      await prisma.pokemon.create({ data: { slug: row.slug, ...data } });
      created += 1;
    }
  }

  const table = effects as Record<string, { rule?: string; effectJa?: string }>;
  for (const nameJa of ABILITY_NOTES) {
    const effect = table[nameJa];
    if (!effect) continue;
    await prisma.ability.upsert({
      where: { nameJa },
      create: { nameJa, effectJa: effect.effectJa ?? "", rule: effect.rule ?? "" },
      update: { effectJa: effect.effectJa ?? "", rule: effect.rule ?? "" },
    });
  }

  for (const slug of RETIRED) {
    const stale = await prisma.pokemon.findUnique({ where: { slug }, include: { partyMembers: true } });
    if (stale && stale.partyMembers.length === 0) await prisma.pokemon.delete({ where: { id: stale.id } });
  }
  console.log(`図鑑を同期しました（新規 ${created}）`);
}

const isMain = process.argv[1]?.includes("sync-pokemon");
if (isMain) {
  const prisma = new PrismaClient();
  syncPokemonCatalog(prisma)
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}

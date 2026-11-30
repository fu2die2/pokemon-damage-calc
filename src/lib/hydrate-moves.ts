import { overlayAbilityEffects } from "@/lib/ability-effects";
import { overlayMoveEffects } from "@/lib/move-effects";
import { prisma } from "@/lib/prisma";

export async function hydrateMoveEffectsFromDb() {
  const rows = await prisma.move.findMany();
  overlayMoveEffects(rows);
}

export async function hydrateAbilitiesFromDb() {
  if (typeof prisma.ability?.findMany !== "function") return;
  const rows = await prisma.ability.findMany();
  overlayAbilityEffects(rows);
}

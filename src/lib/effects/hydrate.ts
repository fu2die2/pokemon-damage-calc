import { overlayAbilityEffects } from "@/lib/effects/abilities";
import { overlayMoveEffects } from "@/lib/effects/moves";
import { prisma } from "@/lib/db/client";

export async function hydrateMoveEffectsFromDb() {
  const rows = await prisma.move.findMany();
  overlayMoveEffects(rows);
}

export async function hydrateAbilitiesFromDb() {
  if (typeof prisma.ability?.findMany !== "function") return;
  const rows = await prisma.ability.findMany();
  overlayAbilityEffects(rows);
}

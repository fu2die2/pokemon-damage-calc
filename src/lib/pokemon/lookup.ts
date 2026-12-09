import { prisma } from "@/lib/db/client";

function normalize(text: string) {
  return text
    .replace(/\s+/g, "")
    .replace(/[ァ-ン]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60))
    .toLowerCase();
}

export async function findPokemonByName(name: string) {
  const all = await prisma.pokemon.findMany();
  const key = normalize(name);
  return (
    all.find((p) => normalize(p.nameJa) === key) ||
    all.find((p) => p.aliases.some((a) => normalize(a) === key)) ||
    all.find((p) => normalize(p.nameJa).includes(key) || key.includes(normalize(p.nameJa))) ||
    all.find((p) => p.aliases.some((a) => normalize(a).includes(key) || key.includes(normalize(a)))) ||
    null
  );
}

export async function findMoveByName(name: string) {
  const all = await prisma.move.findMany();
  const key = normalize(name);
  return (
    all.find((m) => normalize(m.nameJa) === key) ||
    all.find((m) => m.aliases.some((a) => normalize(a) === key)) ||
    all.find((m) => normalize(m.nameJa).includes(key)) ||
    null
  );
}

export async function findSpreadByName(name: string) {
  const all = await prisma.evSpread.findMany();
  const key = normalize(name);
  return (
    all.find((s) => normalize(s.nameJa) === key) ||
    all.find((s) => s.aliases.some((a) => normalize(a) === key)) ||
    null
  );
}

export async function findItemByName(name: string) {
  const all = await prisma.item.findMany();
  const key = normalize(name);
  return (
    all.find((i) => normalize(i.nameJa) === key) ||
    all.find((i) => i.aliases.some((a) => normalize(a) === key)) ||
    null
  );
}

export function relatedMegas<T extends { id: string; nameJa: string }>(picked: T[], all: T[]): T[] {
  const seen = new Set(picked.map((p) => p.id));
  const extra: T[] = [];
  for (const p of picked) {
    const base = p.nameJa.replace(/^メガ/, "").replace(/[ZzＺ]$/, "");
    for (const x of all) {
      if (seen.has(x.id) || !x.nameJa.startsWith("メガ")) continue;
      const rest = x.nameJa.slice(2);
      if (rest.startsWith(base) || rest.replace(/[ZzＺ]$/, "") === base) {
        seen.add(x.id);
        extra.push(x);
      }
    }
  }
  return extra.length ? [...picked, ...extra] : picked;
}

export async function matchPokemonNames(text: string) {
  const all = await prisma.pokemon.findMany();
  const found: typeof all = [];
  const seen = new Set<string>();
  const blob = normalize(text);
  for (const poke of all.sort((a, b) => b.nameJa.length - a.nameJa.length)) {
    const names = [poke.nameJa, ...poke.aliases].sort((a, b) => b.length - a.length);
    if (names.some((n) => blob.includes(normalize(n))) && !seen.has(poke.id)) {
      seen.add(poke.id);
      found.push(poke);
    }
  }
  return relatedMegas(found, all);
}

export { normalize };

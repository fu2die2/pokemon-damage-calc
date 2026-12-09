import { convertSpreadToAp } from "@/lib/stats/calc";

export const PARTY_STORAGE_KEY = "champions-party";
const PARTY_EVENT = "champions-party-change";

export type StoredPokemon = {
  id: string;
  slug?: string;
  nameJa: string;
  types: string[];
  abilities: string[];
  dexNo?: number;
  imageUrl?: string;
  pokemonComUrl?: string;
};

export type StoredMember = {
  slot: number;
  pokemonId: string;
  item: string;
  ability: string;
  nature: string;
  teraType: string;
  hpEv: number;
  atkEv: number;
  defEv: number;
  spaEv: number;
  spdEv: number;
  speEv: number;
  moves: string[];
  pokemon?: StoredPokemon;
};

export type ClientPartyMember = {
  id: string;
  pokemonId: string;
  slot: number;
  item: string;
  ability: string;
  nature: string;
  teraType: string;
  hpEv: number;
  atkEv: number;
  defEv: number;
  spaEv: number;
  spdEv: number;
  speEv: number;
  moves: string[];
};

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function clampAp(value: unknown) {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  if (n <= 32) return Math.floor(n);
  if (n >= 252) return 32;
  if (n === 4 || n === 6) return 2;
  return Math.min(32, Math.round(n / 8));
}

function snapshot(value: unknown): StoredPokemon | undefined {
  if (!value || typeof value !== "object") return undefined;
  const poke = value as Record<string, unknown>;
  const id = text(poke.id, 40);
  const nameJa = text(poke.nameJa, 40);
  if (!id || !nameJa) return undefined;
  return {
    id,
    slug: text(poke.slug, 80) || undefined,
    nameJa,
    types: Array.isArray(poke.types) ? poke.types.filter((type): type is string => typeof type === "string").slice(0, 4) : [],
    abilities: Array.isArray(poke.abilities) ? poke.abilities.filter((ability): ability is string => typeof ability === "string").slice(0, 6) : [],
    dexNo: typeof poke.dexNo === "number" && Number.isFinite(poke.dexNo) ? poke.dexNo : undefined,
    imageUrl: text(poke.imageUrl, 300) || undefined,
    pokemonComUrl: text(poke.pokemonComUrl, 300) || undefined,
  };
}

function memberFrom(value: unknown, index: number): StoredMember | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const pokemonId = text(row.pokemonId, 40);
  if (!pokemonId) return null;
  const moves = Array.isArray(row.moves)
    ? row.moves.filter((move): move is string => typeof move === "string").map((move) => move.trim().slice(0, 40)).filter(Boolean).slice(0, 4)
    : [];
  return {
    slot: index,
    pokemonId,
    item: text(row.item, 40),
    ability: text(row.ability, 40),
    nature: text(row.nature, 40) || "まじめ",
    teraType: text(row.teraType, 40),
    hpEv: clampAp(row.hpEv),
    atkEv: clampAp(row.atkEv),
    defEv: clampAp(row.defEv),
    spaEv: clampAp(row.spaEv),
    spdEv: clampAp(row.spdEv),
    speEv: clampAp(row.speEv),
    moves,
    pokemon: snapshot(row.pokemon),
  };
}

export function readStoredParty(): StoredMember[] | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(PARTY_STORAGE_KEY);
  if (raw == null) return null;
  try {
    const data = JSON.parse(raw) as { members?: unknown };
    if (!Array.isArray(data.members)) return null;
    return data.members.slice(0, 12).flatMap((row, index) => {
      const member = memberFrom(row, index);
      return member ? [member] : [];
    });
  } catch {
    return null;
  }
}

export function writeStoredParty(members: StoredMember[]) {
  if (typeof window === "undefined") return;
  const stored = members.slice(0, 12).flatMap((member, index) => {
    const next = memberFrom(member, index);
    return next ? [next] : [];
  });
  window.localStorage.setItem(PARTY_STORAGE_KEY, JSON.stringify({ members: stored }));
  window.dispatchEvent(new Event(PARTY_EVENT));
}

export function subscribeStoredParty(onChange: () => void) {
  if (typeof window === "undefined") return () => undefined;
  const onStorage = (event: StorageEvent) => {
    if (event.key === PARTY_STORAGE_KEY) onChange();
  };
  window.addEventListener(PARTY_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(PARTY_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export async function ensureLocalParty(): Promise<StoredMember[]> {
  const existing = readStoredParty();
  if (existing !== null) return existing;
  try {
    const res = await fetch("/api/party");
    if (!res.ok) return [];
    const data = (await res.json()) as { members?: unknown };
    const already = readStoredParty();
    if (already !== null) return already;
    const members = Array.isArray(data.members)
      ? data.members.slice(0, 12).flatMap((row, index) => {
          const member = memberFrom(row, index);
          return member ? [member] : [];
        })
      : [];
    writeStoredParty(members);
    return readStoredParty() ?? members;
  } catch {
    return [];
  }
}

export function parseClientParty(raw: unknown): ClientPartyMember[] | null {
  if (!Array.isArray(raw)) return null;
  return raw.slice(0, 12).flatMap((row, index) => {
    const member = memberFrom(row, index);
    if (!member) return [];
    const id = text((row as { id?: unknown }).id, 40) || `local-${member.slot}`;
    return [{
      id,
      pokemonId: member.pokemonId,
      slot: member.slot,
      item: member.item,
      ability: member.ability,
      nature: member.nature,
      teraType: member.teraType,
      hpEv: member.hpEv,
      atkEv: member.atkEv,
      defEv: member.defEv,
      spaEv: member.spaEv,
      spdEv: member.spdEv,
      speEv: member.speEv,
      moves: member.moves,
    }];
  });
}

export function toClientParty(members: StoredMember[]): ClientPartyMember[] {
  return members.filter((member) => member.pokemonId).map((member) => ({
    id: `local-${member.slot}`,
    pokemonId: member.pokemonId,
    slot: member.slot,
    item: member.item,
    ability: member.ability,
    nature: member.nature,
    teraType: member.teraType,
    hpEv: member.hpEv,
    atkEv: member.atkEv,
    defEv: member.defEv,
    spaEv: member.spaEv,
    spdEv: member.spdEv,
    speEv: member.speEv,
    moves: member.moves,
  }));
}

export function toCalcPicks(
  members: StoredMember[],
  roster: Array<{ id?: string; nameJa: string; dexNo?: number; imageUrl?: string; pokemonComUrl?: string }>,
) {
  return members.flatMap((member) => {
    const poke = roster.find((entry) => entry.id === member.pokemonId) ?? (member.pokemon?.id === member.pokemonId ? member.pokemon : undefined);
    if (!poke) return [];
    return [{
      slot: member.slot,
      nameJa: poke.nameJa,
      dexNo: poke.dexNo,
      imageUrl: poke.imageUrl,
      pokemonComUrl: poke.pokemonComUrl,
      ability: member.ability,
      item: member.item,
      nature: member.nature || "まじめ",
      moves: member.moves,
      points: convertSpreadToAp({
        hp: member.hpEv,
        atk: member.atkEv,
        def: member.defEv,
        spa: member.spaEv,
        spd: member.spdEv,
        spe: member.speEv,
      }),
    }];
  });
}

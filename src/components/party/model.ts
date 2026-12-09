import type { StoredMember } from "@/lib/party/local";
import { convertSpreadToAp } from "@/lib/stats/calc";
import type { StatKey } from "@/lib/battle/types";

export type Poke = {
  id: string;
  slug?: string;
  aliases?: string[];
  nameJa: string;
  types: string[];
  abilities: string[];
  dexNo?: number;
  learnset?: string[];
  imageUrl?: string;
  pokemonComUrl?: string;
  hp?: number;
  atk?: number;
  def?: number;
  spa?: number;
  spd?: number;
  spe?: number;
};

export type Move = { nameJa: string; type?: string; category?: string; power?: number };

export type Item = { nameJa: string; aliases?: string[] };

export type Nature = { nameJa: string };

export type Member = {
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
  pokemon?: Poke;
};

export const STAT_FIELDS: { ev: keyof Pick<Member, "hpEv" | "atkEv" | "defEv" | "spaEv" | "spdEv" | "speEv">; key: StatKey }[] = [
  { ev: "hpEv", key: "hp" },
  { ev: "atkEv", key: "atk" },
  { ev: "defEv", key: "def" },
  { ev: "spaEv", key: "spa" },
  { ev: "spdEv", key: "spd" },
  { ev: "speEv", key: "spe" },
];

export const emptyMember = (slot: number): Member => ({
  slot,
  pokemonId: "",
  item: "",
  ability: "",
  nature: "いじっぱり",
  teraType: "",
  hpEv: 0,
  atkEv: 0,
  defEv: 0,
  spaEv: 0,
  spdEv: 0,
  speEv: 0,
  moves: ["", "", "", ""],
});

export function membersFromParty(party: { members: Member[] } | null): Member[] {
  const saved = [...(party?.members ?? [])].sort((a, b) => a.slot - b.slot);
  const count = Math.max(6, saved.length);
  return Array.from({ length: count }, (_, i) => {
    const m = saved[i];
    if (!m) return emptyMember(i);
    const ap = convertSpreadToAp({
      hp: m.hpEv,
      atk: m.atkEv,
      def: m.defEv,
      spa: m.spaEv,
      spd: m.spdEv,
      spe: m.speEv,
    });
    return {
      ...emptyMember(i),
      ...m,
      slot: i,
      hpEv: ap.hp,
      atkEv: ap.atk,
      defEv: ap.def,
      spaEv: ap.spa,
      spdEv: ap.spd,
      speEv: ap.spe,
      moves: [...(m.moves ?? []), "", "", "", ""].slice(0, 4),
    };
  });
}

export const MEGA_SUFFIX = /-mega(?:-[xyz])?$/;

/** きずなへんげは通常のゲッコウガと同じメガゲッコウガへ進む。 */
const MEGA_BASE: Record<string, string> = {
  "greninja-battle-bond": "greninja",
};

export function megaCounterparts(current: Poke | undefined, roster: Poke[]) {
  const slug = current?.slug;
  if (!slug) return [];
  if (MEGA_SUFFIX.test(slug)) {
    const base = roster.find((poke) => poke.slug === slug.replace(MEGA_SUFFIX, ""));
    return base ? [base] : [];
  }
  const family = MEGA_BASE[slug] ?? slug;
  return roster
    .filter((poke) => poke.slug && poke.slug.replace(MEGA_SUFFIX, "") === family && MEGA_SUFFIX.test(poke.slug))
    .sort((a, b) => (a.slug ?? "").localeCompare(b.slug ?? ""));
}

export function hydrateStored(stored: StoredMember[], roster: Poke[]): Member[] {
  return membersFromParty({
    members: stored.map((member) => ({
      ...emptyMember(member.slot),
      ...member,
      pokemon: roster.find((poke) => poke.id === member.pokemonId) ?? (member.pokemon as Poke | undefined),
    })),
  });
}

export function apTotal(m: Member) {
  return STAT_FIELDS.reduce((sum, f) => sum + (m[f.ev] || 0), 0);
}

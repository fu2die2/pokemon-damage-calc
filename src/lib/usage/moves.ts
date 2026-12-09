import moves from "@/data/champions-moves.json";
import { showdownId } from "@/lib/usage/showdown-id";

const NAME_BY_ID = new Map(moves.map((move) => [move.slug.replace(/-/g, ""), move.nameJa]));

export function moveNameJaFromEnglish(name: string) {
  return NAME_BY_ID.get(name.toLowerCase().replace(/[^a-z0-9]/g, ""));
}

export type UsageRow = {
  category?: string;
  name?: string;
  percentage_value?: number | null;
};

/** 技名（日本語）→ 採用率（パーセント）。同じ技が複数行なら高い方を残す。 */
export function moveUsageFromRows(rows: UsageRow[]) {
  const usage: Record<string, number> = {};
  for (const row of rows) {
    if (row.category !== "move" || !row.name) continue;
    const nameJa = moveNameJaFromEnglish(row.name);
    if (!nameJa) continue;
    const value = typeof row.percentage_value === "number" ? row.percentage_value : Number.NaN;
    if (!Number.isFinite(value)) continue;
    usage[nameJa] = Math.max(usage[nameJa] ?? 0, value);
  }
  return usage;
}

export type AbilityUsage = { name: string; value: number };

/** 特性の英語名と採用率。高い順。 */
export function abilityUsageFromRows(rows: UsageRow[]): AbilityUsage[] {
  const usage: AbilityUsage[] = [];
  for (const row of rows) {
    if (row.category !== "ability" || !row.name) continue;
    const value = typeof row.percentage_value === "number" ? row.percentage_value : Number.NaN;
    if (!Number.isFinite(value)) continue;
    usage.push({ name: row.name, value });
  }
  usage.sort((a, b) => b.value - a.value);
  return usage;
}

export type BattleUsage = {
  moves: Record<string, number>;
  abilities: AbilityUsage[];
};

async function fetchUsageRows(slug: string): Promise<UsageRow[]> {
  const id = slug ? showdownId(slug) : "";
  if (!id) return [];
  try {
    const upstream = await fetch(`https://championsbattledata.com/api/battle/Doubles/${encodeURIComponent(id)}`, {
      next: { revalidate: 60 * 60 * 6 },
    });
    if (!upstream.ok) return [];
    const body = (await upstream.json()) as { rows?: UsageRow[] };
    return Array.isArray(body.rows) ? body.rows : [];
  } catch {
    return [];
  }
}

/** ダブルバトルの技・特性採用率。失敗したときは空。 */
export async function fetchBattleUsage(slug: string): Promise<BattleUsage> {
  const rows = await fetchUsageRows(slug);
  return { moves: moveUsageFromRows(rows), abilities: abilityUsageFromRows(rows) };
}

/** ダブルバトルの技採用率。失敗したときは空。 */
export async function fetchMoveUsage(slug: string): Promise<Record<string, number>> {
  return (await fetchBattleUsage(slug)).moves;
}

const abilitySlots = new Map<string, Promise<string[]>>();

function normAbility(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** PokeAPI の特性順。図鑑の特性配列と同じ並び。 */
function pokeapiAbilitySlugs(slug: string): Promise<string[]> {
  const hit = abilitySlots.get(slug);
  if (hit) return hit;
  const pending = fetch(`https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(slug)}`, {
    next: { revalidate: 60 * 60 * 24 },
  })
    .then(async (res) => {
      if (!res.ok) {
        abilitySlots.delete(slug);
        return [];
      }
      const body = (await res.json()) as { abilities?: { slot?: number; ability?: { name?: string } }[] };
      return (body.abilities ?? [])
        .slice()
        .sort((a, b) => (a.slot ?? 0) - (b.slot ?? 0))
        .map((entry) => entry.ability?.name ?? "")
        .filter(Boolean);
    })
    .catch(() => {
      abilitySlots.delete(slug);
      return [];
    });
  abilitySlots.set(slug, pending);
  return pending;
}

/** 採用率が最も高い、そのポケモンが持っている特性。分からなければ先頭。 */
export async function topAbilityJa(slug: string, owned: string[], usage: AbilityUsage[]): Promise<string> {
  const fallback = owned[0] ?? "";
  if (!slug || owned.length === 0 || usage.length === 0) return fallback;
  const slots = await pokeapiAbilitySlugs(slug);
  for (const row of usage) {
    const key = normAbility(row.name);
    const index = slots.findIndex((slot) => normAbility(slot) === key);
    if (index >= 0 && owned[index]) return owned[index];
  }
  return fallback;
}


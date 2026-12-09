import type { UsageRow } from "@/lib/usage/moves";

const NOT_MEGA_STONE = new Set(["eviolite"]);

/** 英語の持ち物名を、図鑑 slug（ハイフンなし）か「メガストーン」に揃える。 */
export function itemNameJaFromEnglish(name: string, bySlugId: Map<string, string>) {
  const id = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!id) return undefined;
  const direct = bySlugId.get(id);
  if (direct) return direct;
  if (id.endsWith("berry")) {
    const berry = bySlugId.get(id.slice(0, -"berry".length));
    if (berry) return berry;
  }
  if (!NOT_MEGA_STONE.has(id) && /ite[xyz]?$/.test(id)) return bySlugId.get("megastone");
  return undefined;
}

/** 持ち物名（日本語）→ 採用率（パーセント）。同じ持ち物が複数行なら高い方を残す。 */
export function itemUsageFromRows(rows: UsageRow[], bySlugId: Map<string, string>) {
  const usage: Record<string, number> = {};
  for (const row of rows) {
    if (row.category !== "held_item" || !row.name) continue;
    const nameJa = itemNameJaFromEnglish(row.name, bySlugId);
    if (!nameJa) continue;
    const value = typeof row.percentage_value === "number" ? row.percentage_value : Number.NaN;
    if (!Number.isFinite(value)) continue;
    usage[nameJa] = Math.max(usage[nameJa] ?? 0, value);
  }
  return usage;
}

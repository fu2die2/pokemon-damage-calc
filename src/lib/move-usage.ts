import moves from "@/data/champions-moves.json";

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


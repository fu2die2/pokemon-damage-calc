export function sortByMoveUsage<T extends { nameJa: string }>(list: T[], usage: Record<string, number>) {
  return [...list].sort((a, b) => {
    const left = usage[a.nameJa] ?? -1;
    const right = usage[b.nameJa] ?? -1;
    if (right !== left) return right - left;
    return a.nameJa.localeCompare(b.nameJa, "ja");
  });
}

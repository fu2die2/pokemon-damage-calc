import { damageItemNames } from "@/lib/effects/items";
import { sortByMoveUsage } from "@/lib/usage/sort";
import { applyStatStage, MAX_AP, STAT_SHORT } from "@/lib/stats/calc";
import type { StatKey, Stats } from "@/lib/battle/types";
import { type MoveOption, type ItemOption, STATS } from "./model";

export function attackingMoves(list: MoveOption[]) {
  return list.filter((move) => move.category === "physical" || move.category === "special");
}

export function itemsForSide(items: ItemOption[], side: "attack" | "defense", selected: string) {
  const names = damageItemNames(side);
  return items.filter((item) => names.has(item.nameJa) || item.nameJa === selected);
}

export function withItemUsage(items: ItemOption[], usage: Record<string, number>) {
  return sortByMoveUsage(items, usage).map((item) => ({ ...item, usage: usage[item.nameJa] }));
}

export function formatStaged(stat: number, stage: number) {
  const shown = applyStatStage(stat, stage);
  if (!stage) return String(shown);
  return `${shown}（${stage > 0 ? "+" : ""}${stage}）`;
}

export function slideStage(current: Stats, key: StatKey, raw: number) {
  const value = Math.max(-6, Math.min(6, Math.round(raw)));
  return { ...current, [key]: value };
}

export function slidePoint(current: Stats, key: StatKey, raw: number) {
  const value = Math.max(0, Math.min(MAX_AP, Math.round(raw)));
  return { ...current, [key]: value };
}

export function pointLabel(points: Stats) {
  const parts = STATS.filter((key) => points[key] > 0).map((key) => `${STAT_SHORT[key]}${points[key]}`);
  return parts.length ? parts.join(" ") : "ポイント0";
}

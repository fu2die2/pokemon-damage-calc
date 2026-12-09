"use client";

import { useQueries } from "@tanstack/react-query";
import { useMemo } from "react";

export type SpeciesUsage = {
  moves: Record<string, number>;
  items: Record<string, number>;
};

const EMPTY_USAGE: SpeciesUsage = { moves: {}, items: {} };

async function fetchUsage(slug: string): Promise<SpeciesUsage> {
  const res = await fetch(`/api/usage?slug=${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error("採用率を読み込めませんでした");
  const data = (await res.json()) as { moves?: Record<string, number>; items?: Record<string, number> };
  return { moves: data.moves ?? {}, items: data.items ?? {} };
}

/** ポケモンごとの採用率。同じポケモンは画面を移動しても取り直さない。 */
export function useSpeciesUsage(slugs: string[]) {
  const key = [...new Set(slugs.filter(Boolean))].sort().join("\0");
  const list = useMemo(() => (key ? key.split("\0") : []), [key]);
  const results = useQueries({
    queries: list.map((slug) => ({
      queryKey: ["usage", slug] as const,
      queryFn: () => fetchUsage(slug),
    })),
  });
  const usage: Record<string, SpeciesUsage> = {};
  list.forEach((slug, index) => {
    usage[slug] = results[index]?.data ?? EMPTY_USAGE;
  });
  return usage;
}

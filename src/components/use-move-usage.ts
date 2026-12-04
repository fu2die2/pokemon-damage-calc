"use client";

import { useEffect, useState } from "react";

export type SpeciesUsage = {
  moves: Record<string, number>;
  items: Record<string, number>;
};

const EMPTY_USAGE: SpeciesUsage = { moves: {}, items: {} };

export function useSpeciesUsage(slugs: string[]) {
  const key = [...new Set(slugs.filter(Boolean))].sort().join(",");
  const [usage, setUsage] = useState<Record<string, SpeciesUsage>>({});

  useEffect(() => {
    const list = key ? key.split(",") : [];
    if (list.length === 0) return;
    let cancel = false;
    void Promise.all(
      list.map(async (slug) => {
        const res = await fetch(`/api/usage?slug=${encodeURIComponent(slug)}`);
        if (!res.ok) return [slug, EMPTY_USAGE] as const;
        const data = (await res.json()) as { moves?: Record<string, number>; items?: Record<string, number> };
        return [slug, { moves: data.moves ?? {}, items: data.items ?? {} }] as const;
      }),
    )
      .then((rows) => {
        if (cancel) return;
        setUsage((current) => {
          const next = { ...current };
          for (const [slug, row] of rows) next[slug] = row;
          return next;
        });
      })
      .catch(() => {
        if (!cancel) setUsage((current) => current);
      });
    return () => {
      cancel = true;
    };
  }, [key]);

  return usage;
}

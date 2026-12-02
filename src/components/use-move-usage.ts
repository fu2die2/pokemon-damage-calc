"use client";

import { useEffect, useState } from "react";

export function useMoveUsage(slugs: string[]) {
  const key = [...new Set(slugs.filter(Boolean))].sort().join(",");
  const [usage, setUsage] = useState<Record<string, Record<string, number>>>({});

  useEffect(() => {
    const list = key ? key.split(",") : [];
    if (list.length === 0) return;
    let cancel = false;
    void Promise.all(
      list.map(async (slug) => {
        const res = await fetch(`/api/usage?slug=${encodeURIComponent(slug)}`);
        if (!res.ok) return [slug, {}] as const;
        const data = (await res.json()) as { moves?: Record<string, number> };
        return [slug, data.moves ?? {}] as const;
      }),
    )
      .then((rows) => {
        if (cancel) return;
        setUsage((current) => {
          const next = { ...current };
          for (const [slug, moves] of rows) next[slug] = moves;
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

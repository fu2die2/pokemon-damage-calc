"use client";

import { useQuery } from "@tanstack/react-query";
import type { Catalog } from "@/lib/catalog/types";

export const CATALOG_QUERY_KEY = ["catalog"] as const;

const NO_POKEMON: Catalog["pokemon"] = [];
const NO_MOVES: Catalog["moves"] = [];
const NO_ITEMS: Catalog["items"] = [];
const NO_NATURES: Catalog["natures"] = [];
const NO_ABILITIES: Catalog["abilities"] = [];

export async function fetchCatalog(): Promise<Catalog> {
  const res = await fetch("/api/catalog");
  if (!res.ok) throw new Error("図鑑を読み込めませんでした");
  return res.json() as Promise<Catalog>;
}

/** 図鑑はセッション中に使い回す。画面を開くたびに取り直さない。 */
export function useCatalog() {
  return useQuery({
    queryKey: CATALOG_QUERY_KEY,
    queryFn: fetchCatalog,
  });
}

export function useCatalogData() {
  const query = useCatalog();
  return {
    ...query,
    pokemon: query.data?.pokemon ?? NO_POKEMON,
    moves: query.data?.moves ?? NO_MOVES,
    items: query.data?.items ?? NO_ITEMS,
    natures: query.data?.natures ?? NO_NATURES,
    abilities: query.data?.abilities ?? NO_ABILITIES,
  };
}

export function CatalogStatus({ pending, error }: { pending: boolean; error: boolean }) {
  if (error) return <p className="p-6 text-sm text-slate-500">図鑑を読み込めませんでした。ページを再読み込みしてください。</p>;
  if (pending) return <p className="p-6 text-sm text-slate-500">図鑑を読み込んでいます</p>;
  return null;
}

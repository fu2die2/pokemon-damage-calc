"use client";

import { useMemo, useState } from "react";
import { PokemonSprite } from "@/components/PokemonSprite";

type Poke = { slug?: string; nameJa: string; types: string[]; hp: number; atk: number; def: number; spa: number; spd: number; spe: number; aliases: string[]; dexNo?: number; imageUrl?: string; pokemonComUrl?: string };
type Term = { term: string; aliases: string[]; meaning: string; category: string };
type Move = { nameJa: string; type: string; category: string; power: number; aliases: string[]; effectJa?: string; hitsMin?: number; hitsMax?: number; powerRule?: string; offensiveStat?: string };

export function DexScreen({
  catalog,
}: {
  catalog: { pokemon: Poke[]; terms: Term[]; moves: Move[] };
}) {
  const [q, setQ] = useState("");
  const { pokemon, terms, moves } = catalog;

  const filteredTerms = useMemo(
    () => terms.filter((t) => `${t.term}${t.aliases.join("")}${t.meaning}`.includes(q)),
    [terms, q],
  );
  const filteredPoke = useMemo(
    () => pokemon.filter((p) => `${p.nameJa}${p.aliases.join("")}`.includes(q)),
    [pokemon, q],
  );
  const filteredMoves = useMemo(
    () => moves.filter((m) => `${m.nameJa}${m.aliases.join("")}${m.effectJa ?? ""}`.includes(q)),
    [moves, q],
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <h1 className="text-xl font-semibold">図鑑・専門用語</h1>
      <p className="mt-1 text-sm text-slate-500">Pokémon Champions 参戦ポケモン（公式イラスト）のみ登録しています。</p>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="確1、HB、珠、カイリュー…"
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
      />

      <section>
        <h2 className="mb-2 text-sm font-medium text-slate-500">用語</h2>
        <div className="grid gap-2 md:grid-cols-2">
          {filteredTerms.map((t) => (
            <div key={t.term} className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex items-center gap-2">
                <span className="font-medium">{t.term}</span>
                <span className="text-xs text-slate-400">{t.category}</span>
              </div>
              {t.aliases.length ? <p className="text-xs text-sky-700">{t.aliases.join(" / ")}</p> : null}
              <p className="mt-1 text-sm text-slate-600">{t.meaning}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-medium text-slate-500">ポケモン</h2>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-400">
              <tr>
                <th className="px-3 py-2">名前</th>
                <th className="px-3 py-2">タイプ</th>
                <th className="px-3 py-2">種族値 H/A/B/C/D/S</th>
              </tr>
            </thead>
            <tbody>
              {filteredPoke.map((p) => (
                <tr key={p.slug ?? p.nameJa} className="border-t border-slate-100">
                  <td className="px-3 py-2">
                    <span className="inline-flex items-center gap-2">
                      <PokemonSprite src={p.imageUrl} fallbackSrc={p.pokemonComUrl} dexNo={p.dexNo} name={p.nameJa} size={40} />
                      {p.nameJa}
                    </span>
                  </td>
                  <td className="px-3 py-2">{p.types.join(" / ")}</td>
                  <td className="px-3 py-2 font-mono text-xs">
                    {p.hp}/{p.atk}/{p.def}/{p.spa}/{p.spd}/{p.spe}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-medium text-slate-500">技</h2>
        <div className="grid gap-2 md:grid-cols-3">
          {filteredMoves.map((m) => (
            <div key={m.nameJa} className="rounded-xl border border-slate-200 bg-white p-3 text-sm">
              <div className="font-medium">{m.nameJa}</div>
              <div className="text-xs text-slate-500">
                {m.type} / {m.category === "physical" ? "物理" : m.category === "special" ? "特殊" : "変化"} / 威力{m.power}
                {m.hitsMax && m.hitsMax > 1 ? ` / ${m.hitsMin}〜${m.hitsMax}回` : ""}
              </div>
              {m.effectJa ? <p className="mt-1 text-xs leading-relaxed text-slate-600">{m.effectJa}</p> : null}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

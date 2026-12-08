"use client";

import { useState } from "react";
import { MoveSelect } from "@/components/MoveSelect";
import { PokemonSprite } from "@/components/PokemonSprite";
import { SearchSelect } from "@/components/SearchSelect";
import { useSpeciesUsage } from "@/components/use-move-usage";
import { sortByMoveUsage } from "@/lib/sort-moves";
import {
  MAX_AP,
  MAX_IVS,
  STAT_JA,
  STAT_SHORT,
  TOTAL_AP,
  calcAllStats,
  natureLabel,
  natureSpec,
  sortedNatures,
  convertSpreadToAp,
} from "@/lib/stats";
import type { StatKey } from "@/lib/types";

type Poke = {
  id: string;
  slug?: string;
  aliases?: string[];
  nameJa: string;
  types: string[];
  abilities: string[];
  dexNo?: number;
  learnset?: string[];
  imageUrl?: string;
  pokemonComUrl?: string;
  hp?: number;
  atk?: number;
  def?: number;
  spa?: number;
  spd?: number;
  spe?: number;
};
type Move = { nameJa: string; type?: string; category?: string; power?: number };
type Item = { nameJa: string; aliases?: string[] };
type Nature = { nameJa: string };

type Member = {
  slot: number;
  pokemonId: string;
  item: string;
  ability: string;
  nature: string;
  teraType: string;
  hpEv: number;
  atkEv: number;
  defEv: number;
  spaEv: number;
  spdEv: number;
  speEv: number;
  moves: string[];
  pokemon?: Poke;
};

const STAT_FIELDS: { ev: keyof Pick<Member, "hpEv" | "atkEv" | "defEv" | "spaEv" | "spdEv" | "speEv">; key: StatKey }[] = [
  { ev: "hpEv", key: "hp" },
  { ev: "atkEv", key: "atk" },
  { ev: "defEv", key: "def" },
  { ev: "spaEv", key: "spa" },
  { ev: "spdEv", key: "spd" },
  { ev: "speEv", key: "spe" },
];

const emptyMember = (slot: number): Member => ({
  slot,
  pokemonId: "",
  item: "",
  ability: "",
  nature: "いじっぱり",
  teraType: "",
  hpEv: 0,
  atkEv: 0,
  defEv: 0,
  spaEv: 0,
  spdEv: 0,
  speEv: 0,
  moves: ["", "", "", ""],
});

function membersFromParty(party: { members: Member[] } | null): Member[] {
  const saved = [...(party?.members ?? [])].sort((a, b) => a.slot - b.slot);
  const count = Math.max(6, saved.length);
  return Array.from({ length: count }, (_, i) => {
    const m = saved[i];
    if (!m) return emptyMember(i);
    const ap = convertSpreadToAp({
      hp: m.hpEv,
      atk: m.atkEv,
      def: m.defEv,
      spa: m.spaEv,
      spd: m.spdEv,
      spe: m.speEv,
    });
    return {
      ...emptyMember(i),
      ...m,
      slot: i,
      hpEv: ap.hp,
      atkEv: ap.atk,
      defEv: ap.def,
      spaEv: ap.spa,
      spdEv: ap.spd,
      speEv: ap.spe,
      moves: [...(m.moves ?? []), "", "", "", ""].slice(0, 4),
    };
  });
}

const MEGA_SUFFIX = /-mega(?:-[xyz])?$/;

function megaCounterparts(current: Poke | undefined, roster: Poke[]) {
  const slug = current?.slug;
  if (!slug) return [];
  if (MEGA_SUFFIX.test(slug)) {
    const base = roster.find((poke) => poke.slug === slug.replace(MEGA_SUFFIX, ""));
    return base ? [base] : [];
  }
  return roster
    .filter((poke) => poke.slug && poke.slug.replace(MEGA_SUFFIX, "") === slug && MEGA_SUFFIX.test(poke.slug))
    .sort((a, b) => (a.slug ?? "").localeCompare(b.slug ?? ""));
}

function apTotal(m: Member) {
  return STAT_FIELDS.reduce((sum, f) => sum + (m[f.ev] || 0), 0);
}

export function PartyScreen({
  catalog,
  party,
}: {
  catalog: { pokemon: Poke[]; moves: Move[]; items: Item[]; natures: Nature[] };
  party: { members: Member[] } | null;
}) {
  const { pokemon, moves, items } = catalog;
  const natures = sortedNatures();
  const [members, setMembers] = useState<Member[]>(() => membersFromParty(party));
  const [status, setStatus] = useState("");

  function update(slot: number, patch: Partial<Member>) {
    setMembers((prev) => prev.map((m) => (m.slot === slot ? { ...m, ...patch } : m)));
  }

  function addFormBelow(slot: number, other: Poke) {
    setMembers((prev) => {
      const index = prev.findIndex((member) => member.slot === slot);
      const source = prev[index];
      if (!source || !other.id) return prev;
      const learn = new Set(other.learnset ?? []);
      const inserted: Member = {
        ...source,
        pokemonId: other.id,
        ability: other.abilities.includes(source.ability) ? source.ability : (other.abilities[0] ?? ""),
        moves: source.moves.map((name) => (name && (learn.size === 0 || learn.has(name)) ? name : "")),
        pokemon: other,
      };
      const next = [...prev];
      next.splice(index + 1, 0, inserted);
      while (next.length > 6 && !next[next.length - 1]?.pokemonId) next.pop();
      return next.map((member, i) => ({ ...member, slot: i }));
    });
  }

  async function save() {
    setStatus("保存中…");
    try {
      const res = await fetch("/api/party", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          members: members
            .filter((m) => m.pokemonId)
            .map((m) => ({
              slot: m.slot,
              pokemonId: m.pokemonId,
              item: m.item,
              ability: m.ability,
              nature: m.nature,
              teraType: m.teraType,
              hpEv: m.hpEv,
              atkEv: m.atkEv,
              defEv: m.defEv,
              spaEv: m.spaEv,
              spdEv: m.spdEv,
              speEv: m.speEv,
              moves: m.moves.filter(Boolean),
            })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setStatus(res.ok ? "保存しました" : (data.error ?? "保存に失敗しました"));
    } catch {
      setStatus("保存に失敗しました");
    }
  }

  const usageBySlug = useSpeciesUsage(members.map((member) => pokemon.find((entry) => entry.id === member.pokemonId)?.slug ?? ""));

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:justify-between sm:gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950">自分のパーティ</h1>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">
            チャンピオンズの能力ポイントは1項目32・合計66。Lv.50・個体値31固定で実数値を出します。メガシンカできるポケモンは、同じ能力のままシンカ前か後を下に追加できます。
          </p>
        </div>
        <button type="button" onClick={() => void save()} className="shrink-0 whitespace-nowrap rounded-full bg-violet-600 px-5 py-2 text-sm font-medium text-white">
          保存
        </button>
      </div>
      {status ? <p className="text-sm text-sky-700">{status}</p> : null}

      <div className="grid gap-4">
        {members.map((m) => {
          const poke = pokemon.find((p) => p.id === m.pokemonId) ?? m.pokemon;
          const learnset = new Set(poke?.learnset ?? []);
          const moveOptions =
            learnset.size > 0
              ? moves.filter((mv) => learnset.has(mv.nameJa) || m.moves.includes(mv.nameJa))
              : moves;
          const rates = poke?.slug ? (usageBySlug[poke.slug]?.moves ?? {}) : {};
          const itemRates = poke?.slug ? (usageBySlug[poke.slug]?.items ?? {}) : {};
          const listedMoves = sortByMoveUsage(moveOptions.length > 0 ? moveOptions : moves, rates).map((mv) => ({
            ...mv,
            usage: rates[mv.nameJa],
          }));
          const listedItems = sortByMoveUsage(items, itemRates);
          const spec = natureSpec(m.nature);
          const used = apTotal(m);
          const remaining = TOTAL_AP - used;
          const forms = megaCounterparts(poke, pokemon);
          const stats =
            poke && poke.hp != null && poke.atk != null
              ? calcAllStats(
                  {
                    hp: poke.hp,
                    atk: poke.atk,
                    def: poke.def ?? 0,
                    spa: poke.spa ?? 0,
                    spd: poke.spd ?? 0,
                    spe: poke.spe ?? 0,
                  },
                  MAX_IVS,
                  { hp: m.hpEv, atk: m.atkEv, def: m.defEv, spa: m.spaEv, spd: m.spdEv, spe: m.speEv },
                  m.nature,
                )
              : null;
          return (
            <div key={m.slot} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <PokemonSprite
                  src={poke?.imageUrl}
                  fallbackSrc={poke?.pokemonComUrl}
                  dexNo={poke?.dexNo}
                  name={poke?.nameJa ?? ""}
                  size={56}
                />
                <div className="text-xs tracking-widest text-slate-400">SLOT {m.slot + 1}</div>
                {forms.length > 0 ? (
                  <div className="ml-auto flex flex-wrap justify-end gap-2">
                    {forms.map((form) => (
                      <button
                        key={form.id}
                        type="button"
                        onClick={() => addFormBelow(m.slot, form)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-700"
                      >
                        {form.nameJa}を下に追加
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
              <div className="grid gap-3 md:grid-cols-4">
                <SearchSelect
                  value={m.pokemonId}
                  placeholder="ポケモン"
                  options={[{ value: "", label: "ポケモン" }, ...pokemon.map((p) => ({ value: p.id, label: p.nameJa, keywords: p.aliases }))]}
                  onChange={(pokemonId) => {
                    const next = pokemon.find((p) => p.id === pokemonId);
                    update(m.slot, {
                      pokemonId,
                      ability: next?.abilities[0] ?? "",
                      moves: ["", "", "", ""],
                    });
                  }}
                />
                <SearchSelect
                  value={m.item}
                  placeholder="持ち物"
                  options={[
                    { value: "", label: "持ち物なし" },
                    ...listedItems.map((item) => ({
                      value: item.nameJa,
                      label: item.nameJa,
                      keywords: item.aliases,
                      usage: itemRates[item.nameJa],
                      hint: itemRates[item.nameJa] != null ? `${itemRates[item.nameJa].toFixed(1)}%` : undefined,
                    })),
                  ]}
                  onChange={(item) => update(m.slot, { item })}
                />
                <SearchSelect
                  value={m.nature}
                  placeholder="性格"
                  options={natures.map((nature) => ({ value: nature, label: natureLabel(nature), keywords: [nature] }))}
                  onChange={(nature) => update(m.slot, { nature })}
                />
                <SearchSelect
                  value={m.ability}
                  placeholder="特性"
                  options={(poke?.abilities?.length ? poke.abilities : [m.ability].filter(Boolean)).map((ability) => ({
                    value: ability,
                    label: ability,
                  }))}
                  onChange={(ability) => update(m.slot, { ability })}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-slate-500">性格補正</span>
                {spec.plus && spec.minus ? (
                  <>
                    <span className="rounded-full bg-rose-100 px-2.5 py-0.5 font-medium text-rose-700">
                      {STAT_JA[spec.plus]} ×1.1 ↑
                    </span>
                    <span className="rounded-full bg-sky-100 px-2.5 py-0.5 font-medium text-sky-800">
                      {STAT_JA[spec.minus]} ×0.9 ↓
                    </span>
                  </>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-600">補正なし</span>
                )}
              </div>

              <div className="mt-3 flex items-baseline justify-between text-xs">
                <span className="font-medium text-slate-600">能力ポイント</span>
                <span className={remaining < 0 ? "font-semibold text-rose-600" : "text-slate-500"}>
                  {used} / {TOTAL_AP}
                  {remaining >= 0 ? `（残り ${remaining}）` : `（${-remaining} 超過）`}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-xs md:grid-cols-6">
                {STAT_FIELDS.map(({ ev, key }) => {
                  const boosted = spec.plus === key;
                  const cut = spec.minus === key;
                  return (
                    <label
                      key={ev}
                      className={`rounded-xl border px-2 py-2 ${
                        boosted
                          ? "border-rose-200 bg-rose-50"
                          : cut
                            ? "border-sky-200 bg-sky-50"
                            : "border-slate-200 bg-slate-50"
                      }`}
                    >
                      <span className="flex items-center justify-between font-medium text-slate-600">
                        <span>
                          {STAT_SHORT[key]}
                          {boosted ? <span className="ml-1 text-rose-600">↑</span> : null}
                          {cut ? <span className="ml-1 text-sky-700">↓</span> : null}
                        </span>
                        <span className="text-[10px] font-normal text-slate-400">{STAT_JA[key]}</span>
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={MAX_AP}
                        value={m[ev]}
                        onChange={(e) =>
                          update(m.slot, { [ev]: Math.max(0, Math.min(MAX_AP, Number(e.target.value) || 0)) })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-sm"
                      />
                      <div className="mt-1 flex items-baseline justify-between">
                        <span className="text-[10px] text-slate-400">実数</span>
                        <span className={`text-sm font-semibold tabular-nums ${boosted ? "text-rose-700" : cut ? "text-sky-800" : "text-slate-800"}`}>
                          {stats ? stats[key] : "—"}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
              <div className="mt-3 grid gap-2 md:grid-cols-4">
                {m.moves.map((move, idx) => (
                  <MoveSelect
                    key={`${m.pokemonId}-${idx}`}
                    value={move}
                    placeholder={`技${idx + 1}`}
                    options={listedMoves}
                    onChange={(nameJa) => {
                      const next = [...m.moves];
                      next[idx] = nameJa;
                      update(m.slot, { moves: next });
                    }}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

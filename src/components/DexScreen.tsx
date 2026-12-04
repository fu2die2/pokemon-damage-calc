"use client";

import { Fragment, useMemo, useState } from "react";
import { PokemonSprite } from "@/components/PokemonSprite";
import { TypeIcon } from "@/components/TypeIcon";
import { hira } from "@/lib/kana";

type Poke = {
  slug: string;
  dexNo: number;
  nameJa: string;
  types: string[];
  abilities: string[];
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
  aliases: string[];
  learnset: string[];
  imageUrl: string;
  pokemonComUrl: string;
};

type Ability = { nameJa: string; effectJa: string };

type Move = {
  nameJa: string;
  type: string;
  category: string;
  power: number;
  accuracy: number;
  effectJa: string;
  hitsMin: number;
  hitsMax: number;
};

const STATS = [
  { key: "hp", label: "HP", short: "H", color: "#ef445c" },
  { key: "atk", label: "こうげき", short: "A", color: "#f47a16" },
  { key: "def", label: "ぼうぎょ", short: "B", color: "#e2a30d" },
  { key: "spa", label: "とくこう", short: "C", color: "#3b82f6" },
  { key: "spd", label: "とくぼう", short: "D", color: "#14967a" },
  { key: "spe", label: "すばやさ", short: "S", color: "#c73bd6" },
] as const;

const FORM_SUFFIXES = [
  "-mega-x",
  "-mega-y",
  "-mega-z",
  "-mega",
  "-paldea-combat-breed",
  "-paldea-blaze-breed",
  "-paldea-aqua-breed",
  "-green-plumage",
  "-blue-plumage",
  "-yellow-plumage",
  "-white-plumage",
  "-low-key",
  "-alola",
  "-hisui",
  "-galar",
  "-midday",
  "-midnight",
  "-dusk",
  "-heat",
  "-wash",
  "-frost",
  "-fan",
  "-mow",
  "-amped",
  "-male",
  "-female",
  "-hero",
  "-zero",
  "-eternal",
  "-blade",
  "-shield",
  "-curly",
  "-droopy",
  "-stretchy",
];

const CATEGORIES = [
  { id: "all", label: "すべて" },
  { id: "physical", label: "物理" },
  { id: "special", label: "特殊" },
  { id: "status", label: "変化" },
] as const;

type CategoryId = (typeof CATEGORIES)[number]["id"];

function categoryLabel(category: string) {
  if (category === "physical") return "物理";
  if (category === "special") return "特殊";
  if (category === "status") return "変化";
  return "—";
}

function categoryRank(category: string) {
  if (category === "physical") return 0;
  if (category === "special") return 1;
  if (category === "status") return 2;
  return 9;
}

function dexLabel(dexNo: number) {
  if (dexNo >= 1 && dexNo <= 1025) return `No.${String(dexNo).padStart(3, "0")}`;
  return "";
}

function familyKey(slug: string) {
  const suffix = FORM_SUFFIXES.find((item) => slug.endsWith(item));
  return suffix ? slug.slice(0, -suffix.length) : slug;
}

function formRank(poke: Poke, family: string) {
  if (poke.slug === family) return 0;
  if (poke.slug.endsWith("-mega-x")) return 40;
  if (poke.slug.endsWith("-mega-y")) return 41;
  if (poke.slug.endsWith("-mega-z")) return 42;
  if (poke.slug.endsWith("-mega")) return 39;
  if (poke.dexNo >= 1 && poke.dexNo <= 1025) return 10;
  return 20;
}

function formLabel(poke: Poke, family: string) {
  if (poke.slug === family) return "通常";
  if (poke.slug.endsWith("-mega-x")) return "メガX";
  if (poke.slug.endsWith("-mega-y")) return "メガY";
  if (poke.slug.endsWith("-mega-z")) return "メガZ";
  if (poke.slug.endsWith("-mega")) return "メガ";
  const paren = poke.nameJa.match(/（(.+)）$/);
  if (paren) return paren[1];
  if (family === "rotom") return poke.nameJa.replace(/ロトム$/, "");
  return poke.nameJa;
}

function barWidth(value: number) {
  if (value <= 0) return 0;
  return Math.min(100, Math.max(10, Math.round((value / 180) * 100)));
}

function bestMatch(rows: Poke[], query: string) {
  if (!query || rows.length === 0) return rows[0];
  return rows.find((poke) => hira(poke.nameJa) === query) ?? rows.find((poke) => hira(poke.nameJa).startsWith(query)) ?? rows[0];
}

function powerText(move: Move | undefined) {
  if (!move || move.category === "status" || move.power <= 0) return "—";
  return String(move.power);
}

function accuracyText(move: Move | undefined) {
  if (!move) return "—";
  if (move.accuracy <= 0) return "必中";
  return String(move.accuracy);
}

export function DexScreen({
  catalog,
}: {
  catalog: { pokemon: Poke[]; abilities: Ability[]; moves: Move[] };
}) {
  const { pokemon, abilities, moves } = catalog;
  const [q, setQ] = useState("");
  const [pinned, setPinned] = useState("");
  const [moveQ, setMoveQ] = useState("");
  const [category, setCategory] = useState<CategoryId>("all");

  const abilityText = useMemo(() => new Map(abilities.map((ability) => [ability.nameJa, ability.effectJa])), [abilities]);
  const moveByName = useMemo(() => new Map(moves.map((move) => [move.nameJa, move])), [moves]);

  const families = useMemo(() => {
    const grouped = new Map<string, Poke[]>();
    for (const poke of pokemon) {
      const key = familyKey(poke.slug);
      const forms = grouped.get(key) ?? [];
      forms.push(poke);
      grouped.set(key, forms);
    }
    return [...grouped.entries()]
      .map(([key, forms]) => ({
        key,
        forms: forms.sort((a, b) => formRank(a, key) - formRank(b, key) || a.dexNo - b.dexNo || a.nameJa.localeCompare(b.nameJa, "ja")),
      }))
      .sort((a, b) => a.forms[0].nameJa.localeCompare(b.forms[0].nameJa, "ja"));
  }, [pokemon]);

  const query = hira(q.trim());
  const filtered = useMemo(() => {
    const rows = pokemon.filter((poke) => {
      if (!query) return true;
      const blob = hira([poke.nameJa, ...poke.aliases, ...poke.types, ...poke.abilities, ...poke.learnset].join("\n"));
      return blob.includes(query);
    });
    return rows.sort((a, b) => a.nameJa.localeCompare(b.nameJa, "ja") || a.slug.localeCompare(b.slug));
  }, [pokemon, query]);

  const pinnedPoke = pokemon.find((poke) => poke.slug === pinned);
  const shown = pinnedPoke ?? bestMatch(filtered, query);
  const shownFamily = shown ? families.find((family) => family.key === familyKey(shown.slug)) : undefined;

  const learnset = useMemo(() => {
    if (!shown) return [];
    const moveQuery = hira(moveQ.trim());
    return shown.learnset
      .map((name) => ({ name, move: moveByName.get(name) }))
      .filter(({ name, move }) => {
        if (category !== "all" && move?.category !== category) return false;
        if (!moveQuery) return true;
        return hira(name).includes(moveQuery) || hira(move?.type ?? "").includes(moveQuery);
      })
      .sort((a, b) => {
        const rank = categoryRank(a.move?.category ?? "") - categoryRank(b.move?.category ?? "");
        if (rank !== 0) return rank;
        return a.name.localeCompare(b.name, "ja");
      });
  }, [shown, moveByName, moveQ, category]);

  function choose(next: string) {
    setPinned(next);
    setMoveQ("");
    setCategory("all");
  }

  function switchForm(next: string) {
    setPinned(next);
  }

  return (
    <div className="mx-auto flex h-full min-h-0 max-w-6xl flex-col">
      <div className="mb-5 shrink-0">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950">図鑑</h1>
        <p className="mt-1 text-sm text-slate-600">チャンピオンズ参戦ポケモンの種族値、特性、覚える技を引けます。</p>
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPinned("");
          }}
          placeholder="名前、タイプ、特性、技"
          className="mt-3 w-full rounded-2xl border border-white bg-white px-4 py-2.5 text-sm shadow-sm outline-none focus:border-slate-300"
        />
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <div className="flex min-h-0 flex-col overflow-hidden rounded-3xl border border-white bg-white shadow-[0_18px_40px_-28px_rgba(15,23,42,0.5)]">
          <p className="shrink-0 border-b border-slate-100 px-4 py-2.5 text-xs font-medium text-slate-500">{filtered.length}匹</p>
          <ul className="min-h-0 flex-1 overflow-auto">
            {filtered.map((poke) => {
              const active = shown?.slug === poke.slug;
              return (
                <li key={poke.slug}>
                  <button
                    type="button"
                    onClick={() => choose(poke.slug)}
                    className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm ${
                      active ? "bg-violet-600 text-white" : "hover:bg-violet-50"
                    }`}
                  >
                    <PokemonSprite src={poke.imageUrl} fallbackSrc={poke.pokemonComUrl} dexNo={poke.dexNo} name={poke.nameJa} size={36} />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{poke.nameJa}</span>
                      <span className="mt-0.5 flex items-center gap-1">
                        {poke.types.map((type) => (
                          <TypeIcon key={type} type={type} />
                        ))}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
            {filtered.length === 0 ? <li className="px-3 py-6 text-sm text-slate-400">該当するポケモンはいません</li> : null}
          </ul>
        </div>

        {shown ? (
          <article className="min-h-0 space-y-4 overflow-auto">
            <header className="flex items-start gap-4 rounded-3xl border border-white bg-white p-5 shadow-[0_18px_40px_-28px_rgba(15,23,42,0.5)]">
              <PokemonSprite src={shown.imageUrl} fallbackSrc={shown.pokemonComUrl} dexNo={shown.dexNo} name={shown.nameJa} size={84} />
              <div className="min-w-0">
                {dexLabel(shownFamily?.forms.find((poke) => poke.dexNo <= 1025)?.dexNo ?? shown.dexNo) ? (
                  <p className="text-xs text-slate-400">{dexLabel(shownFamily?.forms.find((poke) => poke.dexNo <= 1025)?.dexNo ?? shown.dexNo)}</p>
                ) : null}
                <h2 className="text-2xl font-semibold tracking-tight text-slate-950">{shown.nameJa}</h2>
                <p className="mt-1 flex items-center gap-1.5">
                  {shown.types.map((type) => (
                    <span key={type} className="inline-flex items-center gap-1 text-sm text-slate-600">
                      <TypeIcon type={type} className="h-5" />
                      {type}
                    </span>
                  ))}
                </p>
                {shownFamily && shownFamily.forms.length > 1 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {shownFamily.forms.map((form) => {
                      const active = form.slug === shown.slug;
                      return (
                        <button
                          key={form.slug}
                          type="button"
                          onClick={() => switchForm(form.slug)}
                          className={`rounded-full px-3 py-1 text-sm font-medium ${
                            active ? "bg-violet-600 text-white" : "bg-violet-50 text-violet-900 hover:bg-violet-100"
                          }`}
                        >
                          {formLabel(form, shownFamily.key)}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            </header>

            <section className="rounded-3xl border border-white bg-white px-5 py-4 shadow-[0_18px_40px_-28px_rgba(15,23,42,0.5)]">
              <h3 className="text-sm font-semibold text-slate-900">種族値</h3>
              <div className="mt-4 space-y-3">
                {STATS.map((stat) => {
                  const value = shown[stat.key];
                  return (
                    <div key={stat.key} className="grid grid-cols-[4.75rem_2rem_minmax(0,1fr)_3.25rem] items-center gap-3">
                      <span className="text-sm font-medium text-slate-800">{stat.label}</span>
                      <span
                        className="flex size-8 items-center justify-center rounded-lg text-sm font-bold text-white shadow-sm"
                        style={{ backgroundColor: stat.color }}
                      >
                        {stat.short}
                      </span>
                      <span className="h-3.5 overflow-hidden rounded-full bg-slate-100">
                        <span className="block h-full rounded-full" style={{ width: `${barWidth(value)}%`, backgroundColor: stat.color }} />
                      </span>
                      <span className="text-right text-lg font-bold tabular-nums tracking-tight text-slate-950">{value}</span>
                    </div>
                  );
                })}
                <div className="grid grid-cols-[4.75rem_2rem_minmax(0,1fr)_3.25rem] items-center gap-3 border-t border-slate-200 pt-3">
                  <span className="text-sm font-semibold text-slate-900">合計</span>
                  <span />
                  <span />
                  <span className="text-right text-xl font-bold tabular-nums tracking-tight text-slate-950">
                    {shown.hp + shown.atk + shown.def + shown.spa + shown.spd + shown.spe}
                  </span>
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-white bg-white p-5 shadow-[0_18px_40px_-28px_rgba(15,23,42,0.5)]">
              <h3 className="text-sm font-semibold text-slate-900">特性</h3>
              <ul className="mt-2 space-y-2">
                {shown.abilities.map((name) => {
                  const effect = abilityText.get(name);
                  return (
                    <li key={name} className="rounded-2xl bg-slate-50 px-3 py-2.5">
                      <p className="text-sm font-medium">{name}</p>
                      {effect ? <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{effect}</p> : null}
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="rounded-3xl border border-white bg-white p-5 shadow-[0_18px_40px_-28px_rgba(15,23,42,0.5)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  覚える技 <span className="font-normal text-slate-400">{learnset.length}/{shown.learnset.length}</span>
                </h3>
                <div className="flex gap-1">
                  {CATEGORIES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCategory(item.id)}
                      className={`rounded-full px-2.5 py-1 text-xs ${
                        category === item.id ? "bg-violet-600 text-white" : "bg-violet-50 text-violet-800 hover:bg-violet-100"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <input
                value={moveQ}
                onChange={(e) => setMoveQ(e.target.value)}
                placeholder="このポケモンの技を絞る"
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-sky-300"
              />
              <div className="mt-2 overflow-hidden rounded-xl border border-slate-100">
                <table className="w-full table-fixed text-left text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-400">
                    <tr>
                      <th className="w-[34%] px-3 py-2 font-medium">技</th>
                      <th className="w-[18%] px-2 py-2 font-medium">タイプ</th>
                      <th className="w-[14%] px-2 py-2 font-medium">分類</th>
                      <th className="w-[14%] px-2 py-2 text-right font-medium">威力</th>
                      <th className="w-[20%] px-3 py-2 text-right font-medium">命中</th>
                    </tr>
                  </thead>
                  <tbody>
                    {learnset.map(({ name, move }) => {
                      const matched = Boolean(query) && hira(name).includes(query);
                      const tone = matched ? "bg-amber-50" : "";
                      return (
                        <Fragment key={name}>
                        <tr className={`border-t border-slate-100 ${tone}`}>
                          <td className="px-3 pt-2">
                            <span className="font-medium">{name}</span>
                          </td>
                          <td className="px-2 py-2">
                            <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                              <TypeIcon type={move?.type} />
                              {move?.type ?? "—"}
                            </span>
                          </td>
                          <td className="px-2 py-2 text-xs text-slate-600">{categoryLabel(move?.category ?? "")}</td>
                          <td className="px-2 py-2 text-right font-mono text-xs tabular-nums">{powerText(move)}</td>
                          <td className="px-3 py-2 text-right font-mono text-xs tabular-nums">{accuracyText(move)}</td>
                        </tr>
                        <tr className={tone}>
                          <td colSpan={5} className="px-3 pb-2 text-xs leading-relaxed text-slate-600">
                            {move?.effectJa || "効果の説明がありません"}
                          </td>
                        </tr>
                        </Fragment>
                      );
                    })}
                    {learnset.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-3 py-6 text-sm text-slate-400">
                          該当する技はありません
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </section>
          </article>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-400">ポケモンを選んでください</div>
        )}
      </div>
    </div>
  );
}

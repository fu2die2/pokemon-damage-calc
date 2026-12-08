"use client";

import { useEffect, useRef, useState } from "react";
import { FieldOptions } from "@/components/FieldOptions";
import { MoveSelect } from "@/components/MoveSelect";
import { PokemonSprite } from "@/components/PokemonSprite";
import { SearchSelect } from "@/components/SearchSelect";
import { useSpeciesUsage } from "@/components/use-move-usage";
import { DEFAULT_FIELD, type FieldState } from "@/lib/field";
import { damageItemNames } from "@/lib/item-effects";
import { ATTACK_SHORTCUTS, BODY_PRESS_SHORTCUTS, DEFENSE_SHORTCUTS, natureAfterShortcut, pointsAfterShortcut, type PointShortcut } from "@/lib/point-shortcuts";
import { sortByMoveUsage } from "@/lib/sort-moves";
import { applyStatStage, calcStat, MAX_AP, natureForStat, natureLabel, natureSpec, naturesForSide, STAT_JA, STAT_SHORT } from "@/lib/stats";
import type { StatKey, Stats } from "@/lib/types";

type PokemonOption = {
  slug?: string;
  nameJa: string;
  dexNo?: number;
  learnset?: string[];
  abilities?: string[];
  aliases?: string[];
  imageUrl?: string;
  pokemonComUrl?: string;
  hp?: number;
  atk?: number;
  def?: number;
  spa?: number;
  spd?: number;
  spe?: number;
};

type MoveOption = { nameJa: string; category?: string; power?: number; type?: string; effectJa?: string; offensiveStat?: string };

type PartyPick = {
  slot: number;
  nameJa: string;
  dexNo?: number;
  imageUrl?: string;
  pokemonComUrl?: string;
  ability: string;
  item: string;
  nature: string;
  moves: string[];
  points: Stats;
};

type SpreadOption = {
  nameJa: string;
  description: string;
  natureHint: string;
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
};

type ItemOption = { nameJa: string; usage?: number };

const STATS: StatKey[] = ["hp", "atk", "def", "spa", "spd", "spe"];
const EMPTY_POINTS: Stats = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
const ZERO_STAGES: Stats = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
const CALC_FILL_KEY = "calc-fill";

export type CalcFill = {
  attacker?: string;
  defender?: string;
  move?: string;
  attackerPoints: Stats;
  defenderPoints: Stats;
  attackerNature: string;
  defenderNature: string;
  attackerItem: string;
  defenderItem: string;
  attackerAbility?: string;
  defenderAbility?: string;
  attackerStages?: Stats;
  defenderStages?: Stats;
  field?: FieldState;
};

type Line = {
  label?: string;
  result: { min: number; max: number; minPercent: number; maxPercent: number; ko: string; rolls?: number[] };
};

type CalcPayload = {
  attacker: string;
  defender: string;
  move: string;
  spread: string;
  attackerSpread?: string;
  item?: string;
  ability?: string;
  defenderAbility?: string;
  defenderItem?: string;
  attackerNature?: string;
  defenderNature?: string;
  moveType?: string;
  typeMult?: number;
  attackerStats?: Record<StatKey, number>;
  defenderStats?: Record<StatKey, number>;
  lines?: Line[];
  result?: Line["result"];
  error?: string;
};

export function CalcScreen({
  catalog,
  party,
}: {
  catalog: { pokemon: PokemonOption[]; moves: MoveOption[]; spreads: SpreadOption[]; items: ItemOption[] };
  party: PartyPick[];
}) {
  const { pokemon, moves, items } = catalog;
  const defenderNatures = naturesForSide(["def", "spd"]);
  const [attacker, setAttacker] = useState("");
  const [defender, setDefender] = useState("");
  const [move, setMove] = useState("");
  const [attackerPoints, setAttackerPoints] = useState<Stats>({ ...EMPTY_POINTS });
  const [defenderPoints, setDefenderPoints] = useState<Stats>({ ...EMPTY_POINTS });
  const [attackerNature, setAttackerNature] = useState("");
  const [defenderNature, setDefenderNature] = useState("");
  const [attackerAbility, setAttackerAbility] = useState("");
  const [defenderAbility, setDefenderAbility] = useState("");
  const [attackerItem, setAttackerItem] = useState("");
  const [defenderItem, setDefenderItem] = useState("");
  const [attackerStages, setAttackerStages] = useState<Stats>({ ...ZERO_STAGES });
  const [defenderStages, setDefenderStages] = useState<Stats>({ ...ZERO_STAGES });
  const attackerPoke = pokemon.find((p) => p.nameJa === attacker);
  const defenderPoke = pokemon.find((p) => p.nameJa === defender);
  const speciesUsage = useSpeciesUsage([attackerPoke?.slug ?? "", defenderPoke?.slug ?? ""]);
  const attackerUsage = attackerPoke?.slug ? (speciesUsage[attackerPoke.slug]?.moves ?? {}) : {};
  const attackerItemUsage = attackerPoke?.slug ? (speciesUsage[attackerPoke.slug]?.items ?? {}) : {};
  const defenderItemUsage = defenderPoke?.slug ? (speciesUsage[defenderPoke.slug]?.items ?? {}) : {};
  const attackerItems = withItemUsage(itemsForSide(items, "attack", attackerItem), attackerItemUsage);
  const defenderItems = withItemUsage(itemsForSide(items, "defense", defenderItem), defenderItemUsage);
  const [field, setField] = useState<FieldState>(DEFAULT_FIELD);
  const [payload, setPayload] = useState<CalcPayload | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);

  const attackerLearnset = attackerPoke?.learnset ?? [];
  const attackerMoves = sortByMoveUsage(
    attackingMoves(attackerLearnset.length ? moves.filter((mv) => attackerLearnset.includes(mv.nameJa)) : moves),
    attackerUsage,
  ).map((mv) => ({ ...mv, usage: attackerUsage[mv.nameJa] }));
  const selectedMove = attackerMoves.some((m) => m.nameJa === move) ? move : "";
  const moveInfo = moves.find((m) => m.nameJa === selectedMove);
  const usesDefense = moveInfo?.offensiveStat === "def";
  const attackerStats: StatKey[] = usesDefense ? ["def"] : ["atk", "spa"];
  const attackerShortcuts = usesDefense ? BODY_PRESS_SHORTCUTS : ATTACK_SHORTCUTS;
  const attackerNatures = naturesForSide(attackerStats);
  const attackerShownStat: StatKey = usesDefense ? "def" : moveInfo?.category === "special" ? "spa" : "atk";

  useEffect(() => {
    if (!selectedMove || !attacker || !defender) {
      setPayload(null);
      setError("");
      setLoading(false);
      return;
    }
    const id = ++requestId.current;
    const timer = window.setTimeout(() => {
      setLoading(true);
      void fetch("/api/calc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attacker,
          defender,
          move: selectedMove,
          attackerPoints,
          defenderPoints,
          attackerStages,
          defenderStages,
          attackerNature,
          defenderNature,
          attackerAbility,
          defenderAbility,
          item: attackerItem || undefined,
          defenderItem: defenderItem || undefined,
          field,
        }),
      })
        .then((res) => res.json().then((data: CalcPayload) => ({ ok: res.ok, data })))
        .then(({ ok, data }) => {
          if (id !== requestId.current) return;
          if (!ok) {
            setError(data.error ?? "計算に失敗しました");
            return;
          }
          setError("");
          setPayload(data);
        })
        .catch(() => {
          if (id === requestId.current) setError("計算に失敗しました");
        })
        .finally(() => {
          if (id === requestId.current) setLoading(false);
        });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [
    attacker,
    defender,
    selectedMove,
    attackerPoints,
    defenderPoints,
    attackerStages,
    defenderStages,
    attackerNature,
    defenderNature,
    attackerAbility,
    defenderAbility,
    attackerItem,
    defenderItem,
    field,
  ]);

  const applyFillRef = useRef<(fill: CalcFill) => void>(() => {});
  applyFillRef.current = (fill) => {
    const atk = fill.attacker ? pokemon.find((p) => p.nameJa === fill.attacker) : undefined;
    const def = fill.defender ? pokemon.find((p) => p.nameJa === fill.defender) : undefined;
    const atkAbilities = atk?.abilities ?? [];
    const defAbilities = def?.abilities ?? [];
    setAttacker(fill.attacker ?? "");
    setDefender(fill.defender ?? "");
    setMove(fill.move ?? "");
    setAttackerAbility(fill.attackerAbility && atkAbilities.includes(fill.attackerAbility) ? fill.attackerAbility : (atkAbilities[0] ?? ""));
    setDefenderAbility(fill.defenderAbility && defAbilities.includes(fill.defenderAbility) ? fill.defenderAbility : (defAbilities[0] ?? ""));
    setAttackerPoints(fill.attackerPoints ?? { ...EMPTY_POINTS });
    setDefenderPoints(fill.defenderPoints ?? { ...EMPTY_POINTS });
    setAttackerNature(fill.attackerNature || "まじめ");
    setDefenderNature(fill.defenderNature || "まじめ");
    setAttackerItem(fill.attackerItem ?? "");
    setDefenderItem(fill.defenderItem ?? "");
    setAttackerStages(fill.attackerStages ?? { ...ZERO_STAGES });
    setDefenderStages(fill.defenderStages ?? { ...ZERO_STAGES });
    setField(fill.field ?? { ...DEFAULT_FIELD });
    setPayload(null);
    setError("");
  };

  useEffect(() => {
    function take(fill: CalcFill | null) {
      if (fill) applyFillRef.current(fill);
    }
    function onFill(event: Event) {
      sessionStorage.removeItem(CALC_FILL_KEY);
      take((event as CustomEvent<CalcFill>).detail ?? null);
    }
    window.addEventListener("calc-fill", onFill);
    const saved = sessionStorage.getItem(CALC_FILL_KEY);
    if (saved) {
      sessionStorage.removeItem(CALC_FILL_KEY);
      try {
        take(JSON.parse(saved) as CalcFill);
      } catch {
        /* 壊れた下書きは捨てる */
      }
    }
    return () => window.removeEventListener("calc-fill", onFill);
  }, []);

  function chooseAttacker(name: string) {
    setAttacker(name);
    const next = pokemon.find((p) => p.nameJa === name);
    setAttackerAbility(next?.abilities?.[0] ?? "");
    setAttackerStages({ ...ZERO_STAGES });
    const learn = next?.learnset ?? [];
    const pool = attackingMoves(learn.length ? moves.filter((mv) => learn.includes(mv.nameJa)) : moves);
    if (move && !pool.some((m) => m.nameJa === move)) setMove("");
  }

  function chooseDefender(name: string) {
    setDefender(name);
    setDefenderAbility(pokemon.find((p) => p.nameJa === name)?.abilities?.[0] ?? "");
    setDefenderStages({ ...ZERO_STAGES });
  }

  function applyParty(side: "attack" | "defense", member: PartyPick) {
    const next = pokemon.find((p) => p.nameJa === member.nameJa);
    const abilities = next?.abilities ?? [];
    const ability = abilities.includes(member.ability) ? member.ability : (abilities[0] ?? "");
    const points = { ...member.points };
    if (side === "defense") {
      setDefender(member.nameJa);
      setDefenderAbility(ability);
      setDefenderItem(member.item);
      setDefenderNature(member.nature || "まじめ");
      setDefenderPoints(points);
      setDefenderStages({ ...ZERO_STAGES });
      return;
    }
    setAttacker(member.nameJa);
    setAttackerAbility(ability);
    setAttackerItem(member.item);
    setAttackerNature(member.nature || "まじめ");
    setAttackerPoints(points);
    setAttackerStages({ ...ZERO_STAGES });
    const learn = next?.learnset ?? [];
    const pool = attackingMoves(learn.length ? moves.filter((mv) => learn.includes(mv.nameJa)) : moves);
    const registered = member.moves.map((name) => pool.find((mv) => mv.nameJa === name)).find((mv) => mv);
    if (registered) setMove(registered.nameJa);
    else if (!pool.some((mv) => mv.nameJa === move)) {
      const usage = next?.slug ? (speciesUsage[next.slug]?.moves ?? {}) : {};
      setMove(sortByMoveUsage(pool, usage)[0]?.nameJa ?? "");
    }
  }

  const lines = payload?.lines?.length ? payload.lines : payload?.result ? [{ result: payload.result }] : [];

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950">単発計算</h1>
        <p className="mt-1 text-sm text-slate-600">
          パーティのポケモンはボタンですぐ選べます。名前の入力でも選べて、能力ポイントはバーか上下ボタンで1ずつ調整します。
        </p>
      </header>

      <ResultCard
        payload={payload}
        lines={lines}
        loading={loading}
        error={error}
        attackerStat={attackerShownStat}
        attackerSpreadLabel={pointLabel(attackerPoints)}
        defenderSpreadLabel={pointLabel(defenderPoints)}
        attackerStages={attackerStages}
        defenderStages={defenderStages}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <SideCard
          title="攻撃側"
          poke={attackerPoke}
          name={attacker}
          onName={chooseAttacker}
          pokemon={pokemon}
          ability={attackerAbility}
          abilities={attackerPoke?.abilities ?? []}
          onAbility={setAttackerAbility}
          item={attackerItem}
          items={attackerItems}
          onItem={setAttackerItem}
          party={party}
          onParty={(member) => applyParty("attack", member)}
          points={attackerPoints}
          stats={attackerStats}
          natureStats={attackerStats}
          shortcuts={attackerShortcuts}
          onPoint={(key, value) => setAttackerPoints((current) => slidePoint(current, key, value))}
          stages={attackerStages}
          onStage={(key, value) => setAttackerStages((current) => slideStage(current, key, value))}
          nature={attackerNature}
          natures={attackerNatures}
          onNature={setAttackerNature}
        >
          <Field label="技">
            <MoveSelect value={selectedMove} placeholder="技" options={attackerMoves} onChange={setMove} />
            {moveInfo?.effectJa ? <p className="mt-1 text-xs leading-relaxed text-slate-500">{moveInfo.effectJa}</p> : null}
          </Field>
        </SideCard>

        <SideCard
          title="防御側"
          poke={defenderPoke}
          name={defender}
          onName={chooseDefender}
          pokemon={pokemon}
          ability={defenderAbility}
          abilities={defenderPoke?.abilities ?? []}
          onAbility={setDefenderAbility}
          item={defenderItem}
          items={defenderItems}
          onItem={setDefenderItem}
          party={party}
          onParty={(member) => applyParty("defense", member)}
          points={defenderPoints}
          stats={["hp", "def", "spd"]}
          natureStats={["def", "spd"]}
          shortcuts={DEFENSE_SHORTCUTS}
          onPoint={(key, value) => setDefenderPoints((current) => slidePoint(current, key, value))}
          stages={defenderStages}
          onStage={(key, value) => setDefenderStages((current) => slideStage(current, key, value))}
          nature={defenderNature}
          natures={defenderNatures}
          onNature={setDefenderNature}
        />
      </div>

      <FieldOptions value={field} onChange={setField} />
    </div>
  );
}

function ResultCard({
  payload,
  lines,
  loading,
  error,
  attackerStat,
  attackerSpreadLabel,
  defenderSpreadLabel,
  attackerStages,
  defenderStages,
}: {
  payload: CalcPayload | null;
  lines: Line[];
  loading: boolean;
  error: string;
  attackerStat: StatKey;
  attackerSpreadLabel: string;
  defenderSpreadLabel: string;
  attackerStages: Stats;
  defenderStages: Stats;
}) {
  const hp = payload?.defenderStats?.hp ?? 0;
  const chip = typeChip(payload?.typeMult);
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-medium text-slate-800">計算結果</h2>
        {loading ? <span className="text-xs text-slate-400">計算中…</span> : null}
      </div>
      {error ? <p className="mt-3 text-sm text-amber-700">{error}</p> : null}
      {!error && lines.length === 0 ? <p className="mt-3 text-sm text-slate-400">条件を選ぶとここに出ます。</p> : null}
      {payload && lines.length > 0 ? (
        <div className="mt-3 space-y-4">
          <p className="text-sm leading-relaxed text-slate-600">
            <span className="font-medium text-slate-800">{payload.attacker}</span>
            （{payload.ability || "特性なし"}／{payload.item || "持ち物なし"}・{attackerSpreadLabel}）の
            <span className="font-medium text-slate-800">{payload.move}</span>
            {chip ? (
              <span className={`mx-1 inline-flex rounded-full px-2 py-0.5 align-middle text-[11px] font-medium ${chip.className}`}>
                {payload.moveType ? `${payload.moveType} ` : ""}
                {chip.label}
              </span>
            ) : null}
            → <span className="font-medium text-slate-800">{payload.defender}</span>
            （{payload.defenderAbility || "特性なし"}
            {payload.defenderItem ? `／${payload.defenderItem}` : ""}・{defenderSpreadLabel}）
          </p>
          <div className={`grid gap-3 ${lines.length > 1 ? "max-w-3xl sm:grid-cols-2" : "max-w-md"}`}>
            {lines.map((line, index) => (
              <DamageMeter key={`${line.label ?? "line"}-${index}`} line={line} hp={hp} />
            ))}
          </div>
          {payload.attackerStats && payload.defenderStats ? (
            <p className="text-xs text-slate-500">
              実数値　{STAT_SHORT[attackerStat]}
              {formatStaged(payload.attackerStats[attackerStat], attackerStages[attackerStat])}
              　防御 H{payload.defenderStats.hp} / B{formatStaged(payload.defenderStats.def, defenderStages.def)} / D{formatStaged(payload.defenderStats.spd, defenderStages.spd)}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function DamageMeter({ line, hp }: { line: Line; hp: number }) {
  const { result } = line;
  const tone = koTone(result.ko);
  const chance = ohkoChance(result.rolls ?? [], hp, result.ko);
  const summary = chance == null ? result.ko : `${result.ko}（${chance}%）`;
  return (
    <div className={`rounded-xl px-4 py-3 ${tone.panel}`}>
      {line.label ? <div className={`mb-1 text-xs font-semibold ${tone.sub}`}>{line.label}</div> : null}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className={`text-3xl font-semibold tracking-tight tabular-nums ${tone.text}`}>
            {result.min}〜{result.max}
          </div>
          <div className={`mt-0.5 text-sm font-bold tabular-nums ${tone.sub}`}>
            {result.minPercent}%〜{result.maxPercent}%
          </div>
        </div>
        <div className="text-right">
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tone.badge}`}>{result.ko}</span>
          {chance != null ? (
            <p className="mt-1 text-sm font-semibold tabular-nums text-[#f6d5ea]">1発で倒せる確率 {chance}%</p>
          ) : null}
        </div>
      </div>
      <DamageBar minPercent={result.minPercent} maxPercent={result.maxPercent} tone={tone} hp={hp} label={`${result.min}〜${result.max}（${result.minPercent}%〜${result.maxPercent}%） ${summary}`} />
    </div>
  );
}

function DamageBar({
  minPercent,
  maxPercent,
  tone,
  hp,
  label,
}: {
  minPercent: number;
  maxPercent: number;
  tone: KoTone;
  hp: number;
  label: string;
}) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const minW = shown ? Math.min(100, Math.max(0, minPercent)) : 0;
  const maxW = shown ? Math.min(100, Math.max(0, maxPercent)) : 0;
  return (
    <div className="mt-3">
      <div className={`mb-1 flex items-center justify-between text-[11px] font-medium ${tone.sub}`}>
        <span>ダメージ</span>
        <span className="tabular-nums">HP {hp || "—"}</span>
      </div>
      <div role="img" aria-label={label} className={`relative h-7 overflow-hidden rounded-full shadow-inner ${tone.track}`}>
        <div
          className={`absolute inset-y-0 left-0 ${tone.range} motion-safe:transition-[width] motion-safe:duration-500 motion-safe:ease-out`}
          style={{ width: `${maxW}%` }}
        >
          <div className="damage-stripe absolute inset-0" />
        </div>
        <div
          className={`absolute inset-y-0 left-0 ${tone.solid} motion-safe:transition-[width] motion-safe:duration-500 motion-safe:ease-out`}
          style={{ width: `${minW}%` }}
        />
      </div>
      <div className={`mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-medium ${tone.sub}`}>
        <span className="inline-flex items-center gap-1">
          <span className={`size-2.5 rounded-sm ${tone.solid}`} />
          確定
        </span>
        <span className="inline-flex items-center gap-1">
          <span className={`damage-stripe size-2.5 rounded-sm ${tone.range}`} />
          乱数の幅
        </span>
        <span className="inline-flex items-center gap-1">
          <span className={`size-2.5 rounded-sm ring-1 ring-[#9a45c8]/40 ${tone.track}`} />
          残りHP
        </span>
      </div>
    </div>
  );
}

type KoTone = { panel: string; solid: string; range: string; track: string; text: string; sub: string; badge: string };

function koTone(ko: string): KoTone {
  if (ko === "無効") {
    return { panel: "bg-[#1a1524]", solid: "bg-[#8b74a8]", range: "bg-[#4a3d5c]", track: "bg-[#2a2238]", text: "text-[#f6f2fb]", sub: "text-[#d7c6e8]", badge: "bg-[#3a2a52] text-[#f6f2fb]" };
  }
  if (ko === "確定1発") {
    return { panel: "bg-[#9a45c8]", solid: "bg-[#f6f2fb]", range: "bg-[#f6f2fb]/55", track: "bg-[#6b2f8c]", text: "text-white", sub: "text-white", badge: "bg-[#f6f2fb] text-[#5c1d78]" };
  }
  if (ko.startsWith("乱数1")) {
    return { panel: "bg-[#c43b86]", solid: "bg-[#f6f2fb]", range: "bg-[#f6f2fb]/55", track: "bg-[#8a2458]", text: "text-white", sub: "text-white", badge: "bg-[#f6f2fb] text-[#7a2048]" };
  }
  if (ko.startsWith("確定2")) {
    return { panel: "bg-[#f3e8ff]", solid: "bg-[#9a45c8]", range: "bg-[#d8b4fe]", track: "bg-[#e4d4f5]", text: "text-[#1a1028]", sub: "text-[#3b2758]", badge: "bg-[#9a45c8] text-white" };
  }
  if (ko.startsWith("乱数2")) {
    return { panel: "bg-[#f3e8ff]", solid: "bg-[#c43b86]", range: "bg-[#f0a8cc]", track: "bg-[#e4d4f5]", text: "text-[#1a1028]", sub: "text-[#3b2758]", badge: "bg-[#c43b86] text-white" };
  }
  if (ko.startsWith("確定3") || ko.startsWith("乱数3")) {
    return { panel: "bg-[#efe6fb]", solid: "bg-[#7c3aed]", range: "bg-[#c4b5fd]", track: "bg-[#e4d8f2]", text: "text-[#1a1028]", sub: "text-[#3b2758]", badge: "bg-[#5b3a86] text-white" };
  }
  return { panel: "bg-[#f7f3fc]", solid: "bg-[#9a45c8]", range: "bg-[#d8b4fe]", track: "bg-[#e4d8f2]", text: "text-[#1a1028]", sub: "text-[#3b2758]", badge: "bg-[#2a1844] text-white" };
}

function ohkoChance(rolls: number[], hp: number, ko: string) {
  if (ko !== "乱数1発" || hp <= 0 || rolls.length === 0) return null;
  const hits = rolls.filter((damage) => damage >= hp).length;
  return Math.round((hits / rolls.length) * 1000) / 10;
}

function typeChip(mult?: number) {
  if (mult == null) return null;
  if (mult === 0) return { label: "無効", className: "bg-slate-200 text-slate-600" };
  if (mult >= 4) return { label: "4倍", className: "bg-rose-600 text-white" };
  if (mult >= 2) return { label: "抜群", className: "bg-rose-500 text-white" };
  if (mult <= 0.25) return { label: "1/4", className: "bg-sky-200 text-sky-900" };
  if (mult < 1) return { label: "いまひとつ", className: "bg-sky-100 text-sky-800" };
  return { label: "等倍", className: "bg-slate-200 text-slate-700" };
}

function SideCard({
  title,
  poke,
  name,
  onName,
  pokemon,
  party = [],
  onParty,
  ability,
  abilities,
  onAbility,
  item,
  items,
  onItem,
  points,
  stats = STATS,
  natureStats = [],
  shortcuts,
  onPoint,
  stages = ZERO_STAGES,
  onStage,
  nature,
  natures,
  onNature,
  children,
}: {
  title: string;
  poke?: PokemonOption;
  name: string;
  onName: (name: string) => void;
  pokemon: PokemonOption[];
  party?: PartyPick[];
  onParty?: (member: PartyPick) => void;
  ability: string;
  abilities: string[];
  onAbility: (name: string) => void;
  item: string;
  items: ItemOption[];
  onItem: (name: string) => void;
  points: Stats;
  stats?: StatKey[];
  natureStats?: StatKey[];
  shortcuts: PointShortcut[];
  onPoint: (key: StatKey, value: number) => void;
  stages?: Stats;
  onStage?: (key: StatKey, value: number) => void;
  nature: string;
  natures: string[];
  onNature: (name: string) => void;
  children?: React.ReactNode;
}) {
  const shown = [...stats, ...STATS.filter((key) => points[key] > 0 && !stats.includes(key))];
  const stageKeys = STATS.filter((key) => key !== "hp" && (shown.includes(key) || stages[key] !== 0));
  const total = shown.reduce((sum, key) => sum + points[key], 0);
  const spec = natureSpec(nature);
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-medium text-slate-800">{title}</h2>
      {party.length > 0 && onParty ? (
        <div className="mt-2 flex flex-wrap gap-1">
          {party.map((member) => {
            const on = name === member.nameJa;
            return (
              <button
                key={member.slot}
                type="button"
                aria-pressed={on}
                onClick={() => onParty(member)}
                className={`inline-flex items-center gap-1 rounded-full border py-0.5 pl-0.5 pr-2 text-[11px] ${on ? "border-violet-600 bg-violet-600 text-white" : "border-slate-200 bg-white text-slate-700"}`}
              >
                <PokemonSprite src={member.imageUrl} fallbackSrc={member.pokemonComUrl} dexNo={member.dexNo} name={member.nameJa} size={22} />
                {member.nameJa}
              </button>
            );
          })}
        </div>
      ) : null}
      <div className="mt-3 flex items-center gap-3">
        <PokemonSprite src={poke?.imageUrl} fallbackSrc={poke?.pokemonComUrl} dexNo={poke?.dexNo} name={name} size={64} />
        <SearchSelect
          value={name}
          placeholder="ポケモン名"
          options={pokemon.map((entry) => ({ value: entry.nameJa, label: entry.nameJa, keywords: entry.aliases }))}
          onChange={onName}
        />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="特性">
          <SearchSelect
            value={abilities.includes(ability) ? ability : (abilities[0] ?? "")}
            placeholder="特性"
            disabled={abilities.length === 0}
            options={abilities.map((nameJa) => ({ value: nameJa, label: nameJa }))}
            onChange={onAbility}
          />
        </Field>
        <Field label="持ち物">
          <SearchSelect
            value={item}
            placeholder="持ち物"
            options={[
              { value: "", label: "なし" },
              ...items.map((entry) => ({
                value: entry.nameJa,
                label: entry.nameJa,
                usage: entry.usage,
                hint: entry.usage != null ? `${entry.usage.toFixed(1)}%` : undefined,
              })),
            ]}
            onChange={onItem}
          />
        </Field>
        <Field label="性格">
          <SearchSelect
            value={nature}
            placeholder="性格"
            options={(nature && !natures.includes(nature) ? [nature, ...natures] : natures).map((nameJa) => ({
              value: nameJa,
              label: natureLabel(nameJa),
              keywords: [nameJa],
            }))}
            onChange={onNature}
          />
        </Field>
        {children}
      </div>
      <div className="mt-4">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs text-slate-500">能力ポイント</span>
          <span className="text-[11px] text-slate-400">合計 {total}</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {shortcuts.map((shortcut) => {
            const neutral = !spec.plus && !spec.minus;
            const filled = shortcut.stats.every((key) => points[key] === MAX_AP);
            const zerosOk = (shortcut.zero ?? []).every((key) => points[key] === 0);
            const on = Boolean(nature) && filled && zerosOk && (shortcut.specialize ? spec.plus === shortcut.stats[0] : neutral);
            return (
              <button
                key={shortcut.label}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  const next = pointsAfterShortcut(points, shortcut);
                  for (const key of STATS) {
                    if (next[key] !== points[key]) onPoint(key, next[key]);
                  }
                  onNature(natureAfterShortcut(shortcut));
                }}
                className={`rounded-full border px-2 py-0.5 text-[11px] ${on ? "border-violet-600 bg-violet-600 text-white" : "border-slate-200 bg-white text-slate-600"}`}
              >
                {shortcut.label}
              </button>
            );
          })}
        </div>
        <div className="mt-3 space-y-2">
          {shown.map((key) => (
            <PointSlider
              key={key}
              stat={key}
              points={points}
              poke={poke}
              nature={nature}
              onPoint={onPoint}
              onNature={natureStats.includes(key) ? onNature : undefined}
            />
          ))}
        </div>
        {onStage ? (
          <div className="mt-4">
            <span className="text-xs text-slate-500">能力上昇</span>
            <div className="mt-2 space-y-2">
              {stageKeys.map((key) => (
                  <StageRow
                    key={key}
                    stat={key}
                    stage={stages[key]}
                    points={points}
                    poke={poke}
                    nature={nature}
                    onStage={onStage}
                  />
                ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function StageRow({
  stat,
  stage,
  points,
  poke,
  nature,
  onStage,
}: {
  stat: StatKey;
  stage: number;
  points: Stats;
  poke?: PokemonOption;
  nature: string;
  onStage: (key: StatKey, value: number) => void;
}) {
  const base = poke && typeof poke[stat] === "number" ? calcStat(poke[stat] ?? 0, 31, points[stat], 50, nature, stat) : null;
  const boosted = base == null ? null : applyStatStage(base, stage);
  const label = stage > 0 ? `+${stage}` : String(stage);
  const tone = stage > 0 ? "text-rose-600" : stage < 0 ? "text-sky-700" : "text-slate-700";
  return (
    <div className="grid grid-cols-[1rem_1.5rem_minmax(0,1fr)_1.5rem_6rem_2.75rem] items-center gap-1">
      <span className="text-xs font-medium text-slate-500" title={STAT_JA[stat]}>
        {STAT_SHORT[stat]}
      </span>
      <button type="button" aria-label={`${STAT_JA[stat]}のランクを1下げる`} disabled={stage <= -6} onClick={() => onStage(stat, stage - 1)} className={stepClass}>
        −
      </button>
      <input
        type="range"
        min={-6}
        max={6}
        step={1}
        value={stage}
        aria-label={`${STAT_JA[stat]}のランク ${label}`}
        onChange={(e) => onStage(stat, Number(e.target.value))}
        className="h-2 w-full min-w-0 cursor-pointer accent-violet-600"
      />
      <button type="button" aria-label={`${STAT_JA[stat]}のランクを1上げる`} disabled={stage >= 6} onClick={() => onStage(stat, stage + 1)} className={stepClass}>
        +
      </button>
      <span className={`text-right text-xs font-medium tabular-nums ${tone}`}>{label}</span>
      <span className="text-right text-xs font-medium tabular-nums text-slate-900">{boosted ?? "—"}</span>
    </div>
  );
}

function PointSlider({
  stat,
  points,
  poke,
  nature,
  onPoint,
  onNature,
}: {
  stat: StatKey;
  points: Stats;
  poke?: PokemonOption;
  nature: string;
  onPoint: (key: StatKey, value: number) => void;
  onNature?: (name: string) => void;
}) {
  const spec = natureSpec(nature);
  const actual = poke && typeof poke[stat] === "number" ? calcStat(poke[stat] ?? 0, 31, points[stat], 50, nature, stat) : null;
  const tone = spec.plus === stat ? "text-rose-600" : spec.minus === stat ? "text-sky-700" : "text-slate-900";
  const mark = spec.plus === stat ? "↑" : spec.minus === stat ? "↓" : "";
  const value = points[stat];
  return (
    <div className="grid grid-cols-[1rem_1.5rem_minmax(0,1fr)_1.5rem_6rem_2.75rem] items-center gap-1">
      <span className="text-xs font-medium text-slate-500" title={STAT_JA[stat]}>
        {STAT_SHORT[stat]}
      </span>
      <button type="button" aria-label={`${STAT_JA[stat]}を1下げる`} disabled={value <= 0} onClick={() => onPoint(stat, value - 1)} className={stepClass}>
        −
      </button>
      <input
        type="range"
        min={0}
        max={MAX_AP}
        step={1}
        value={value}
        aria-label={`${STAT_JA[stat]} ${value} 実数値 ${actual ?? "なし"}`}
        onChange={(e) => onPoint(stat, Number(e.target.value))}
        className="h-2 w-full min-w-0 cursor-pointer accent-violet-600"
      />
      <button type="button" aria-label={`${STAT_JA[stat]}を1上げる`} disabled={value >= MAX_AP} onClick={() => onPoint(stat, value + 1)} className={stepClass}>
        +
      </button>
      <span className="flex justify-end gap-0.5">
        {onNature ? (
          <>
            <button type="button" aria-label={`${STAT_JA[stat]}を性格で上げる`} aria-pressed={spec.plus === stat} onClick={() => onNature(natureForStat(stat, "plus"))} className={natureClass(spec.plus === stat, "plus")}>
              ↑
            </button>
            <button type="button" aria-label={`${STAT_JA[stat]}の性格補正をなくす`} aria-pressed={Boolean(nature) && spec.plus !== stat && spec.minus !== stat} onClick={() => onNature(natureForStat(stat, "none"))} className={chipClass(Boolean(nature) && spec.plus !== stat && spec.minus !== stat)}>
              無
            </button>
            <button type="button" aria-label={`${STAT_JA[stat]}を性格で下げる`} aria-pressed={spec.minus === stat} onClick={() => onNature(natureForStat(stat, "minus"))} className={natureClass(spec.minus === stat, "minus")}>
              ↓
            </button>
          </>
        ) : null}
      </span>
      <span className={`text-right leading-tight tabular-nums ${tone}`}>
        <span className="block text-[10px] text-slate-400">{value}</span>
        <span className="block text-xs font-medium">
          {actual ?? "—"}
          {mark}
        </span>
      </span>
    </div>
  );
}

const stepClass = "h-6 w-6 shrink-0 rounded border border-slate-200 text-sm leading-none text-slate-700 disabled:opacity-30";

function chipClass(on: boolean) {
  return `h-6 shrink-0 rounded border px-1.5 text-[11px] leading-none ${on ? "border-violet-600 bg-violet-600 text-white" : "border-slate-200 bg-white text-slate-600"}`;
}

function natureClass(on: boolean, mode: "plus" | "minus") {
  if (!on) return chipClass(false);
  return mode === "plus"
    ? "h-6 shrink-0 rounded border border-rose-600 bg-rose-600 px-1.5 text-[11px] leading-none text-white"
    : "h-6 shrink-0 rounded border border-sky-700 bg-sky-700 px-1.5 text-[11px] leading-none text-white";
}

function attackingMoves(list: MoveOption[]) {
  return list.filter((move) => move.category === "physical" || move.category === "special");
}

function itemsForSide(items: ItemOption[], side: "attack" | "defense", selected: string) {
  const names = damageItemNames(side);
  return items.filter((item) => names.has(item.nameJa) || item.nameJa === selected);
}

function withItemUsage(items: ItemOption[], usage: Record<string, number>) {
  return sortByMoveUsage(items, usage).map((item) => ({ ...item, usage: usage[item.nameJa] }));
}

function formatStaged(stat: number, stage: number) {
  const shown = applyStatStage(stat, stage);
  if (!stage) return String(shown);
  return `${shown}（${stage > 0 ? "+" : ""}${stage}）`;
}

function slideStage(current: Stats, key: StatKey, raw: number) {
  const value = Math.max(-6, Math.min(6, Math.round(raw)));
  return { ...current, [key]: value };
}

function slidePoint(current: Stats, key: StatKey, raw: number) {
  const value = Math.max(0, Math.min(MAX_AP, Math.round(raw)));
  return { ...current, [key]: value };
}

function pointLabel(points: Stats) {
  const parts = STATS.filter((key) => points[key] > 0).map((key) => `${STAT_SHORT[key]}${points[key]}`);
  return parts.length ? parts.join(" ") : "ポイント0";
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="text-xs text-slate-500">
      <label>
        {label}
        <div className="mt-1">{children}</div>
      </label>
      {hint ? <p className="mt-1 text-[11px] text-slate-400">{hint}</p> : null}
    </div>
  );
}

"use client";
import { PokemonSprite } from "@/components/ui/PokemonSprite";
import { SearchSelect } from "@/components/ui/SearchSelect";
import { natureAfterShortcut, pointsAfterShortcut, type PointShortcut } from "@/lib/stats/shortcuts";
import { applyStatStage, calcStat, MAX_AP, natureForStat, natureLabel, natureSpec, STAT_JA, STAT_SHORT } from "@/lib/stats/calc";
import type { StatKey, Stats } from "@/lib/battle/types";
import { type PokemonOption, type PartyPick, type ItemOption, STATS, ZERO_STAGES } from "./model";

export function SideCard({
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

export function StageRow({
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

export function PointSlider({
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

export const stepClass = "h-6 w-6 shrink-0 rounded border border-slate-200 text-sm leading-none text-slate-700 disabled:opacity-30";

export function chipClass(on: boolean) {
  return `h-6 shrink-0 rounded border px-1.5 text-[11px] leading-none ${on ? "border-violet-600 bg-violet-600 text-white" : "border-slate-200 bg-white text-slate-600"}`;
}

export function natureClass(on: boolean, mode: "plus" | "minus") {
  if (!on) return chipClass(false);
  return mode === "plus"
    ? "h-6 shrink-0 rounded border border-rose-600 bg-rose-600 px-1.5 text-[11px] leading-none text-white"
    : "h-6 shrink-0 rounded border border-sky-700 bg-sky-700 px-1.5 text-[11px] leading-none text-white";
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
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

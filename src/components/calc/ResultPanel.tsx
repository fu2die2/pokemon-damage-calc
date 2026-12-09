"use client";
import { useEffect, useState } from "react";
import { ohkoChance } from "@/lib/damage/ko";
import { STAT_SHORT } from "@/lib/stats/calc";
import type { StatKey, Stats } from "@/lib/battle/types";
import { formatStaged } from "./helpers";
import { type Line, type CalcPayload } from "./model";

export function ResultCard({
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

export function DamageMeter({ line, hp }: { line: Line; hp: number }) {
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

export function DamageBar({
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

export type KoTone = { panel: string; solid: string; range: string; track: string; text: string; sub: string; badge: string };

export function koTone(ko: string): KoTone {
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

export function typeChip(mult?: number) {
  if (mult == null) return null;
  if (mult === 0) return { label: "無効", className: "bg-slate-200 text-slate-600" };
  if (mult >= 4) return { label: "4倍", className: "bg-rose-600 text-white" };
  if (mult >= 2) return { label: "抜群", className: "bg-rose-500 text-white" };
  if (mult <= 0.25) return { label: "1/4", className: "bg-sky-200 text-sky-900" };
  if (mult < 1) return { label: "いまひとつ", className: "bg-sky-100 text-sky-800" };
  return { label: "等倍", className: "bg-slate-200 text-slate-700" };
}

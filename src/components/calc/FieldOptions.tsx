"use client";

import {
  HITS_LABEL,
  HITS_MODES,
  STATUS_LABEL,
  STATUSES,
  TERRAIN_LABEL,
  TERRAINS,
  WEATHER_LABEL,
  WEATHERS,
  type FieldState,
} from "@/lib/battle/field";

const selectClass = "w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm text-slate-800";

export function FieldOptions({ value, onChange }: { value: FieldState; onChange: (next: FieldState) => void }) {
  function patch(part: Partial<FieldState>) {
    onChange({ ...value, ...part });
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-medium text-slate-800">状況オプション</h2>
      <p className="mt-1 text-xs text-slate-500">天候・フィールド、連続技、おはかまいりなどの条件です。しっぺがえしなどは先攻・後攻の両方を表示します。</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs text-slate-500">
          天候
          <select className={`${selectClass} mt-1`} value={value.weather} onChange={(e) => patch({ weather: e.target.value as FieldState["weather"] })}>
            {WEATHERS.map((w) => (
              <option key={w} value={w}>
                {WEATHER_LABEL[w]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-slate-500">
          フィールド
          <select className={`${selectClass} mt-1`} value={value.terrain} onChange={(e) => patch({ terrain: e.target.value as FieldState["terrain"] })}>
            {TERRAINS.map((t) => (
              <option key={t} value={t}>
                {TERRAIN_LABEL[t]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-slate-500">
          味方の瀕死（おはかまいり）
          <select className={`${selectClass} mt-1`} value={value.faintedAllies} onChange={(e) => patch({ faintedAllies: Number(e.target.value) })}>
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}体
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-slate-500">
          自分が攻撃を受けた回数（ふんどのこぶし）
          <select className={`${selectClass} mt-1`} value={value.timesHit} onChange={(e) => patch({ timesHit: Number(e.target.value) })}>
            {[0, 1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n}回
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-slate-500">
          自分の残りHP
          <select className={`${selectClass} mt-1`} value={value.hpPercent} onChange={(e) => patch({ hpPercent: Number(e.target.value) })}>
            {[100, 75, 50, 33, 25, 10, 1].map((n) => (
              <option key={n} value={n}>
                {n}%
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-slate-500">
          相手の残りHP
          <select className={`${selectClass} mt-1`} value={value.foeHpPercent} onChange={(e) => patch({ foeHpPercent: Number(e.target.value) })}>
            {[100, 75, 50, 25, 1].map((n) => (
              <option key={n} value={n}>
                {n}%
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-slate-500">
          自分の状態異常
          <select className={`${selectClass} mt-1`} value={value.status} onChange={(e) => patch({ status: e.target.value as FieldState["status"] })}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-slate-500">
          相手の状態異常
          <select className={`${selectClass} mt-1`} value={value.foeStatus} onChange={(e) => patch({ foeStatus: e.target.value as FieldState["foeStatus"] })}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-slate-500">
          相手の持ち物
          <select className={`${selectClass} mt-1`} value={value.foeHasItem ? "yes" : "no"} onChange={(e) => patch({ foeHasItem: e.target.value === "yes" })}>
            <option value="yes">あり（はたきおとす1.5倍）</option>
            <option value="no">なし</option>
          </select>
        </label>
        <label className="text-xs text-slate-500">
          行動順（アナライズ）
          <select className={`${selectClass} mt-1`} value={value.movesLast ? "last" : "first"} onChange={(e) => patch({ movesLast: e.target.value === "last" })}>
            <option value="first">先攻</option>
            <option value="last">後攻（威力1.3倍）</option>
          </select>
        </label>
        <label className="text-xs text-slate-500">
          もらいび
          <select className={`${selectClass} mt-1`} value={value.flashFire ? "on" : "off"} onChange={(e) => patch({ flashFire: e.target.value === "on" })}>
            <option value="off">未発動</option>
            <option value="on">発動（ほのおの威力1.5倍）</option>
          </select>
        </label>
        <label className="text-xs text-slate-500">
          交代（はりこみ）
          <select className={`${selectClass} mt-1`} value={value.foeSwitched ? "yes" : "no"} onChange={(e) => patch({ foeSwitched: e.target.value === "yes" })}>
            <option value="no">通常</option>
            <option value="yes">交代直後（ダメージ2倍）</option>
          </select>
        </label>
        <label className="text-xs text-slate-500">
          性別（とうそうしん）
          <select className={`${selectClass} mt-1`} value={value.rivalry} onChange={(e) => patch({ rivalry: e.target.value as FieldState["rivalry"] })}>
            <option value="none">不明・性別なし</option>
            <option value="same">同性（1.25倍）</option>
            <option value="opposite">異性（0.75倍）</option>
          </select>
        </label>
        <label className="text-xs text-slate-500">
          連続技
          <select className={`${selectClass} mt-1`} value={value.hitsMode} onChange={(e) => patch({ hitsMode: e.target.value as FieldState["hitsMode"] })}>
            {HITS_MODES.map((m) => (
              <option key={m} value={m}>
                {HITS_LABEL[m]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-slate-500">
          自分の能力ランク合計（アシストパワー）
          <select className={`${selectClass} mt-1`} value={value.boostStages} onChange={(e) => patch({ boostStages: Number(e.target.value) })}>
            {[0, 1, 2, 3, 4, 6, 8, 12].map((n) => (
              <option key={n} value={n}>
                +{n}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 self-end pb-2 text-xs text-slate-600">
          <input type="checkbox" checked={value.reflect} onChange={(e) => patch({ reflect: e.target.checked })} />
          リフレクター（物理半減）
        </label>
        <label className="flex items-center gap-2 self-end pb-2 text-xs text-slate-600">
          <input type="checkbox" checked={value.lightScreen} onChange={(e) => patch({ lightScreen: e.target.checked })} />
          ひかりのかべ（特殊半減）
        </label>
      </div>
    </section>
  );
}

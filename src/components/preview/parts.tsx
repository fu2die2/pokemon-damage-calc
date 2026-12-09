"use client";
import { PokemonSprite } from "@/components/ui/PokemonSprite";
import { TypeIcon } from "@/components/ui/TypeIcon";
import { type FieldState } from "@/lib/battle/field";
import { defensiveAbilityChoices, getAbilityEffect } from "@/lib/effects/abilities";
import { getMoveEffect } from "@/lib/effects/moves";
import { moveSituations, situationActive, type MoveSituation } from "@/lib/effects/situations";
import { type AttackerBlock, type CompactResult, type MoveSpreadRow, type PokeFace } from "@/lib/preview/types";

export function AttackerCell({ poke, item, ability }: { poke: PokeFace; item: string; ability?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <PokemonSprite src={poke.imageUrl} fallbackSrc={poke.pokemonComUrl} dexNo={poke.dexNo} name={poke.nameJa} size={40} />
      <div className="min-w-0">
        <div className="font-medium">{poke.nameJa}</div>
        <div className="mt-0.5 flex gap-0.5">
          {(poke.types ?? []).map((t) => (
            <TypeIcon key={t} type={t} className="h-3.5" />
          ))}
        </div>
        {ability ? <div className="mt-0.5 text-[11px] text-slate-500">{ability}</div> : null}
        {item ? <div className="mt-0.5 text-[11px] text-slate-400">{item}</div> : null}
      </div>
    </div>
  );
}

export function DefenderAbilityBar({
  owned,
  selected,
  disabled,
  onToggle,
  label,
  mode = "defense",
}: {
  owned: string[];
  selected: string;
  disabled: boolean;
  onToggle: (name: string) => void;
  label: string;
  mode?: "defense" | "all";
}) {
  const choices =
    mode === "all"
      ? owned.map((name) => ({ name, effectJa: getAbilityEffect(name).effectJa }))
      : defensiveAbilityChoices(owned);
  if (choices.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1">
      <span className="mr-1 text-[10px] text-slate-400">{label}</span>
      {choices.map((choice) => {
        const on = selected === choice.name;
        return (
          <button
            key={choice.name}
            type="button"
            title={choice.effectJa}
            aria-pressed={on}
            disabled={disabled}
            onClick={() => onToggle(choice.name)}
            className={`rounded-full border px-1.5 py-0.5 text-[10px] leading-tight disabled:opacity-50 ${on ? "border-sky-600 bg-sky-100 font-medium text-sky-950" : "border-slate-200 bg-white text-slate-600"}`}
          >
            {choice.name}
          </button>
        );
      })}
    </div>
  );
}

export function MoveSituationBar({
  move,
  attacker,
  field,
  disabled,
  onToggle,
}: {
  move: MoveSpreadRow;
  attacker: AttackerBlock;
  field: FieldState;
  disabled: boolean;
  onToggle: (choice: MoveSituation) => void;
}) {
  const known = getMoveEffect(move.name);
  const choices = moveSituations({
    name: move.name,
    type: move.baseType || move.type || known.type,
    category: move.category || known.category,
    powerRule: move.powerRule === undefined ? known.powerRule : move.powerRule,
    hitsMax: move.hitsMax ?? known.hitsMax,
    ability: attacker.ability,
    attackerTypes: attacker.types,
    item: attacker.item,
    offensiveStat: known.offensiveStat,
    offensivePokemon: known.offensivePokemon,
  });
  if (choices.length === 0) return null;
  return (
    <div className="mt-1.5 flex flex-wrap gap-1">
      {choices.map((choice) => {
        const on = situationActive(field, choice.apply);
        return (
          <button
            key={choice.id}
            type="button"
            title={choice.title}
            aria-pressed={on}
            disabled={disabled}
            onClick={() => onToggle(choice)}
            className={`rounded-full border px-1.5 py-0.5 text-[10px] leading-tight disabled:opacity-50 ${on ? "border-amber-500 bg-amber-100 font-medium text-amber-950" : "border-slate-200 bg-slate-50 text-slate-600"}`}
          >
            {choice.label}
          </button>
        );
      })}
    </div>
  );
}

export function TypeMultHint({ mult }: { mult: number }) {
  if (mult === 0) return <p className="mt-0.5 text-[11px] text-slate-400">無効</p>;
  if (mult >= 4) return <p className="mt-0.5 text-[11px] font-medium text-rose-600">弱点×4</p>;
  if (mult >= 2) return <p className="mt-0.5 text-[11px] font-medium text-rose-600">弱点</p>;
  if (mult <= 0.25) return <p className="mt-0.5 text-[11px] text-sky-700">1/4</p>;
  if (mult <= 0.5) return <p className="mt-0.5 text-[11px] text-sky-700">いまひとつ</p>;
  return null;
}

export function DamageCell({ result, typeMult, label }: { result?: CompactResult; typeMult: number; label?: string }) {
  if (!result) {
    return <div className="rounded-xl bg-slate-50 px-2 py-2 text-center text-xs text-slate-300">—</div>;
  }
  const pct = Math.min(100, result.minPercent);
  const tone = koTone(result.ko, typeMult);
  return (
    <div className={`min-w-0 rounded-xl px-2.5 py-2.5 sm:px-3 sm:py-3 ${tone.box}`}>
      {label ? <p className={`mb-1.5 text-[10px] font-semibold ${tone.sub}`}>{label}</p> : null}
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className={`text-[12px] font-bold leading-none tabular-nums sm:text-[13px] ${tone.text}`}>
          {result.minPercent}〜{result.maxPercent}%
        </span>
        <span className={`rounded-full px-2 py-1 text-[11px] font-bold leading-none ${tone.badge}`}>{result.ko}</span>
      </div>
      <div className={`mt-2.5 h-2 overflow-hidden rounded-full ${tone.track}`}>
        <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${Math.max(typeMult === 0 ? 0 : 6, pct)}%` }} />
      </div>
      <p className={`mt-1.5 text-xs font-semibold tabular-nums ${tone.sub}`}>
        {result.min}〜{result.max}
      </p>
    </div>
  );
}

export function koTone(ko: string, typeMult: number) {
  if (typeMult === 0 || ko === "無効") {
    return { box: "bg-[#1a1524]", text: "text-[#d7c6e8]", badge: "bg-[#3a2a52] text-[#f6f2fb]", bar: "bg-[#8b74a8]", track: "bg-black/40", sub: "text-[#d7c6e8]" };
  }
  if (ko === "確定1発") {
    return { box: "bg-[#9a45c8]", text: "text-white", badge: "bg-[#f6f2fb] text-[#5c1d78]", bar: "bg-[#f6f2fb]", track: "bg-black/25", sub: "text-white" };
  }
  if (ko.startsWith("乱数1")) {
    return { box: "bg-[#c43b86]", text: "text-white", badge: "bg-[#f6f2fb] text-[#7a2048]", bar: "bg-[#f6f2fb]", track: "bg-black/25", sub: "text-white" };
  }
  if (ko.startsWith("確定2")) {
    return { box: "bg-[#f3e8ff]", text: "text-[#1a1028]", badge: "bg-[#9a45c8] text-white", bar: "bg-[#9a45c8]", track: "bg-[#d8c4ef]", sub: "text-[#3b2758]" };
  }
  if (ko.startsWith("乱数2")) {
    return { box: "bg-[#f3e8ff]", text: "text-[#1a1028]", badge: "bg-[#c43b86] text-white", bar: "bg-[#c43b86]", track: "bg-[#e4d4f5]", sub: "text-[#3b2758]" };
  }
  if (ko.startsWith("確定3") || ko.startsWith("乱数3")) {
    return { box: "bg-[#efe6fb]", text: "text-[#1a1028]", badge: "bg-[#5b3a86] text-white", bar: "bg-[#7c5caf]", track: "bg-[#dccfee]", sub: "text-[#3b2758]" };
  }
  return { box: "bg-[#f7f3fc]", text: "text-[#1a1028]", badge: "bg-[#2a1844] text-white", bar: "bg-[#9a45c8]", track: "bg-[#e4d8f2]", sub: "text-[#3b2758]" };
}

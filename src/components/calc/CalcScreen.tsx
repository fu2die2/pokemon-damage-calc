"use client";
import { useEffect, useRef, useState } from "react";
import { FieldOptions } from "@/components/calc/FieldOptions";
import { MoveSelect } from "@/components/ui/MoveSelect";
import { useSpeciesUsage } from "@/components/ui/use-move-usage";
import { DEFAULT_FIELD, type FieldState } from "@/lib/battle/field";
import { ATTACK_SHORTCUTS, BODY_PRESS_SHORTCUTS, DEFENSE_SHORTCUTS } from "@/lib/stats/shortcuts";
import { sortByMoveUsage } from "@/lib/usage/sort";
import { ensureLocalParty, readStoredParty, subscribeStoredParty, toCalcPicks } from "@/lib/party/local";
import { CatalogStatus, useCatalogData } from "@/lib/query/catalog";
import { isCurrentCalc, nextCalcRequest } from "@/lib/session/calc";
import { useCalcSession } from "@/lib/session/context";
import { naturesForSide } from "@/lib/stats/calc";
import type { StatKey, Stats } from "@/lib/battle/types";
import { type PartyPick, EMPTY_POINTS, ZERO_STAGES, CALC_FILL_KEY, type CalcFill, type CalcPayload } from "./model";
import { attackingMoves, itemsForSide, withItemUsage, slideStage, slidePoint, pointLabel } from "./helpers";
import { ResultCard } from "./ResultPanel";
import { SideCard, Field } from "./SideCard";
export type { CalcFill } from "./model";

export function CalcScreen() {
  const catalog = useCatalogData();
  const { pokemon, moves, items } = catalog;
  const [party, setParty] = useState<PartyPick[]>([]);
  useEffect(() => {
    if (!catalog.data) return;
    const apply = (members: Parameters<typeof toCalcPicks>[0]) => setParty(toCalcPicks(members, pokemon));
    void ensureLocalParty().then(apply);
    return subscribeStoredParty(() => apply(readStoredParty() ?? []));
  }, [catalog.data, pokemon]);
  const defenderNatures = naturesForSide(["def", "spd"]);
  const {
    attacker,
    defender,
    move,
    attackerPoints,
    defenderPoints,
    attackerNature,
    defenderNature,
    attackerAbility,
    defenderAbility,
    attackerItem,
    defenderItem,
    attackerStages,
    defenderStages,
    field,
    payload,
    error,
    loading,
    setCalc,
  } = useCalcSession();
  const setAttacker = (value: string) => setCalc("attacker", value);
  const setDefender = (value: string) => setCalc("defender", value);
  const setMove = (value: string) => setCalc("move", value);
  const setAttackerPoints = (value: Stats | ((prev: Stats) => Stats)) => setCalc("attackerPoints", value);
  const setDefenderPoints = (value: Stats | ((prev: Stats) => Stats)) => setCalc("defenderPoints", value);
  const setAttackerNature = (value: string) => setCalc("attackerNature", value);
  const setDefenderNature = (value: string) => setCalc("defenderNature", value);
  const setAttackerAbility = (value: string) => setCalc("attackerAbility", value);
  const setDefenderAbility = (value: string) => setCalc("defenderAbility", value);
  const setAttackerItem = (value: string) => setCalc("attackerItem", value);
  const setDefenderItem = (value: string) => setCalc("defenderItem", value);
  const setAttackerStages = (value: Stats | ((prev: Stats) => Stats)) => setCalc("attackerStages", value);
  const setDefenderStages = (value: Stats | ((prev: Stats) => Stats)) => setCalc("defenderStages", value);
  const setField = (value: FieldState) => setCalc("field", value);
  const setPayload = (value: CalcPayload | null) => setCalc("payload", value);
  const setError = (value: string) => setCalc("error", value);
  const setLoading = (value: boolean) => setCalc("loading", value);
  const attackerPoke = pokemon.find((p) => p.nameJa === attacker);
  const defenderPoke = pokemon.find((p) => p.nameJa === defender);
  const speciesUsage = useSpeciesUsage([attackerPoke?.slug ?? "", defenderPoke?.slug ?? ""]);
  const attackerUsage = attackerPoke?.slug ? (speciesUsage[attackerPoke.slug]?.moves ?? {}) : {};
  const attackerItemUsage = attackerPoke?.slug ? (speciesUsage[attackerPoke.slug]?.items ?? {}) : {};
  const defenderItemUsage = defenderPoke?.slug ? (speciesUsage[defenderPoke.slug]?.items ?? {}) : {};
  const attackerItems = withItemUsage(itemsForSide(items, "attack", attackerItem), attackerItemUsage);
  const defenderItems = withItemUsage(itemsForSide(items, "defense", defenderItem), defenderItemUsage);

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
    const id = nextCalcRequest();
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
          if (!isCurrentCalc(id)) return;
          if (!ok) {
            setError(data.error ?? "計算に失敗しました");
            return;
          }
          setError("");
          setPayload(data);
        })
        .catch(() => {
          if (isCurrentCalc(id)) setError("計算に失敗しました");
        })
        .finally(() => {
          if (isCurrentCalc(id)) setLoading(false);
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
  useEffect(() => {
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
  });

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

  if (!catalog.data) return <CatalogStatus pending={!catalog.isError} error={catalog.isError} />;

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

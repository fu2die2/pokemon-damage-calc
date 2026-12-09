"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PokemonSprite } from "@/components/ui/PokemonSprite";
import { TypeIcon } from "@/components/ui/TypeIcon";
import { DEFAULT_FIELD, type FieldState } from "@/lib/battle/field";
import { ensureLocalParty, readStoredParty, subscribeStoredParty, toClientParty, type StoredMember } from "@/lib/party/local";
import { isCurrentPreview, nextPreviewRequest } from "@/lib/session/preview";
import { usePreviewSession } from "@/lib/session/context";
import { clearSituation, moveFieldKey, situationActive, type MoveSituation } from "@/lib/effects/situations";
import { type DefenderBlock } from "@/lib/preview/types";
import { type Opponent, type PartyMember, spreadLabels, ATTACKER_PEEK, splitStoredPreview, asPreview, asOpponents, selectedDefenderAbility, collectDefenderAbilities, foeSituationAttacker, collectMoveFields, fileToDataUrl } from "./model";
import { AttackerCell, DefenderAbilityBar, MoveSituationBar, TypeMultHint, DamageCell } from "./parts";

export function PreviewScreen() {
  const {
    fileLabel,
    names,
    warning,
    loading,
    moveFields,
    defenderAbilities,
    opponents,
    summary,
    incoming,
    side,
    selectedIds,
    activeOpponent,
    loadedJob,
    setPreview,
    updatePreview,
  } = usePreviewSession();
  const setFileLabel = (value: string) => setPreview("fileLabel", value);
  const setNames = (value: string) => setPreview("names", value);
  const setWarning = (value: string) => setPreview("warning", value);
  const setLoading = (value: boolean) => setPreview("loading", value);
  const setMoveFields = (value: Record<string, Partial<FieldState>>) => setPreview("moveFields", value);
  const setDefenderAbilities = (value: Record<string, string>) => setPreview("defenderAbilities", value);
  const setOpponents = (value: Opponent[]) => setPreview("opponents", value);
  const setSummary = (value: DefenderBlock[]) => setPreview("summary", value);
  const setIncoming = (value: DefenderBlock[]) => setPreview("incoming", value);
  const setSide = (value: "ours" | "foe") => setPreview("side", value);
  const setSelectedIds = (value: string[] | ((prev: string[]) => string[])) => setPreview("selectedIds", value);
  const setActiveOpponent = (value: string | ((prev: string) => string)) => setPreview("activeOpponent", value);
  const moveFieldsRef = useRef(moveFields);
  const defenderAbilitiesRef = useRef(defenderAbilities);
  useEffect(() => {
    moveFieldsRef.current = moveFields;
    defenderAbilitiesRef.current = defenderAbilities;
  }, [moveFields, defenderAbilities]);
  const [party, setParty] = useState<PartyMember[]>([]);
  const [bodyHeight, setBodyHeight] = useState<number>();
  const bodyRef = useRef<HTMLDivElement>(null);
  const storedRef = useRef<StoredMember[]>([]);

  useEffect(() => {
    const apply = (members: StoredMember[]) => {
      storedRef.current = members;
      setParty(members.flatMap((member) => {
        if (!member.pokemon?.nameJa) return [];
        return [{
          id: `local-${member.slot}`,
          slot: member.slot,
          item: member.item,
          ability: member.ability,
          pokemon: {
            nameJa: member.pokemon.nameJa,
            types: member.pokemon.types,
            dexNo: member.pokemon.dexNo ?? 0,
            imageUrl: member.pokemon.imageUrl ?? "",
            pokemonComUrl: member.pokemon.pokemonComUrl ?? "",
          },
        }];
      }));
    };
    void ensureLocalParty().then(apply);
    return subscribeStoredParty(() => apply(readStoredParty() ?? []));
  }, []);

  useEffect(() => {
    if (loadedJob) return;
    void fetch("/api/preview")
      .then((r) => r.json())
      .then((job) => {
        updatePreview((current) => {
          if (current.loadedJob || current.summary.length > 0 || current.names) return { ...current, loadedJob: true };
          if (!job || job.error) return { ...current, loadedJob: true };
          const stored = splitStoredPreview(job.results);
          const next = stored.summary;
          if (next.length === 0) return { ...current, loadedJob: true };
          const faces = asOpponents(job.opponents, next);
          return {
            ...current,
            loadedJob: true,
            summary: next,
            incoming: stored.incoming,
            moveFields: collectMoveFields(next),
            defenderAbilities: collectDefenderAbilities(next),
            opponents: faces,
            activeOpponent: current.activeOpponent || faces[0]?.nameJa || next[0]?.nameJa || "",
          };
        });
      })
      .catch(() => updatePreview((current) => ({ ...current, loadedJob: true })));
  }, [loadedJob, updatePreview]);

  async function onFile(file: File) {
    setFileLabel(file.name);
    setLoading(true);
    setWarning("");
    const dataUrl = await fileToDataUrl(file);
    const analyzed = await fetch("/api/preview/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: dataUrl, mimeType: file.type || "image/png" }),
    }).then((r) => r.json());
    if (analyzed.warning) setWarning(analyzed.warning);
    const detected = (analyzed.names as string[] | undefined)?.join("、") ?? "";
    if (detected) setNames(detected);
    setLoading(false);
  }

  function previewAttackerIds() {
    if (selectedIds.length > 0) return selectedIds;
    const shown = new Set(summary.flatMap((block) => block.attackers.map((atk) => atk.nameJa)));
    return party.filter((member) => shown.has(member.pokemon.nameJa)).map((member) => member.id);
  }

  async function runPreview(next?: { moveFields?: Record<string, Partial<FieldState>>; defenderAbilities?: Record<string, string> }) {
    const attackerIds = previewAttackerIds();
    if (attackerIds.length === 0) {
      setWarning("計算する自分のポケモンを選んでください");
      return;
    }
    if (selectedIds.length === 0) setSelectedIds(attackerIds);
    const id = nextPreviewRequest();
    const fields = next?.moveFields ?? moveFieldsRef.current;
    const abilities = next?.defenderAbilities ?? defenderAbilitiesRef.current;
    const text = names.trim() || opponents.map((o) => o.nameJa).join("、");
    setLoading(true);
    setWarning("");
    try {
      const res = await fetch("/api/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          names: text.split(/[、,\s]+/).filter(Boolean),
          field: DEFAULT_FIELD,
          attackerIds,
          party: toClientParty(storedRef.current),
          moveFields: fields,
          defenderAbilities: abilities,
        }),
      });
      const data = await res.json();
      if (!isCurrentPreview(id)) return;
      if (!res.ok) {
        setWarning(data.error ?? "失敗しました");
        return;
      }
      const next = asPreview(data.summary);
      const faces = asOpponents(data.opponents, next);
      setSummary(next);
      setIncoming(asPreview(data.incoming));
      setOpponents(faces);
      setActiveOpponent((current) => (faces.some((o) => o.nameJa === current) ? current : faces[0]?.nameJa || ""));
    } finally {
      if (isCurrentPreview(id)) setLoading(false);
    }
  }

  function toggleSituation(attackerName: string, moveName: string, choice: MoveSituation) {
    const key = moveFieldKey(attackerName, moveName);
    const prev = moveFieldsRef.current;
    const current = prev[key] ?? {};
    const effective = { ...DEFAULT_FIELD, ...current };
    const nextPatch = situationActive(effective, choice.apply)
      ? { ...current, ...clearSituation(choice.group) }
      : { ...current, ...choice.apply };
    const next = { ...prev, [key]: nextPatch };
    moveFieldsRef.current = next;
    setMoveFields(next);
    void runPreview({ moveFields: next });
  }

  function toggleDefenderAbility(opponentName: string, abilityName: string) {
    const prev = defenderAbilitiesRef.current;
    const block = [...summary, ...incoming].find((entry) => entry.nameJa === opponentName);
    const effective = block ? selectedDefenderAbility(block, prev) : "";
    const next = { ...prev };
    next[opponentName] = effective === abilityName ? "" : abilityName;
    defenderAbilitiesRef.current = next;
    setDefenderAbilities(next);
    void runPreview({ defenderAbilities: next });
  }

  function toggleMember(id: string) {
    setSelectedIds((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
  }

  const selectedNames = new Set(party.filter((m) => selectedIds.includes(m.id)).map((m) => m.pokemon.nameJa));
  const oursBlock = summary.find((block) => block.nameJa === activeOpponent) ?? null;
  const foeBlock = incoming.find((block) => block.nameJa === activeOpponent) ?? null;
  const headerBlock = oursBlock ?? foeBlock;
  const abilityBlock = side === "foe" ? (foeBlock ?? headerBlock) : headerBlock;
  const activeBlock = side === "foe" ? foeBlock : oursBlock;
  const visibleAttackers =
    selectedNames.size === 0 ? [] : (activeBlock?.attackers ?? []).filter((atk) => selectedNames.has(atk.nameJa));
  const attackerKey = visibleAttackers.map((atk) => `${atk.nameJa}:${atk.moves.length}`).join("|");

  useLayoutEffect(() => {
    const root = bodyRef.current;
    if (!root) return;
    const measure = () => {
      const starts = [...root.querySelectorAll<HTMLElement>("[data-attacker-start]")];
      if (starts.length === 0) {
        setBodyHeight(undefined);
        return;
      }
      const firstTop = starts[0].getBoundingClientRect().top;
      const spanned = starts[0].querySelector("td[rowspan]") ?? starts[0];
      const block = starts[1] ? starts[1].getBoundingClientRect().top - firstTop : spanned.getBoundingClientRect().height;
      const head = root.querySelector("thead")?.getBoundingClientRect().height ?? 0;
      const next = Math.ceil(head + block + ATTACKER_PEEK);
      setBodyHeight((current) => (current === next ? current : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, [attackerKey, activeOpponent, side]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950">選出プレ計算</h1>
        <p className="mt-1 text-sm text-slate-600">
          自分のパーティから計算するポケモンを選び、相手をクリックするとその1体だけ表示します。「相手の攻撃」では、使用率トップ5の攻撃技を無振りとA特化・C特化（ボディプレスはB特化）で自分の登録ステータスに当てます。特性は採用率1位です。
        </p>
      </header>

      <section className="relative z-40 rounded-2xl border border-slate-200 bg-white p-5">
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-sm text-slate-500">
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void onFile(file);
            }}
          />
          {fileLabel}
        </label>
        <div className="mt-4 flex gap-2">
          <input
            value={names}
            onChange={(e) => setNames(e.target.value)}
            placeholder="カイリュー、ガブリアス、サーフゴー…"
            className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => void runPreview()}
            className="rounded-full bg-violet-600 px-5 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {loading ? "計算中…" : "プレ計算"}
          </button>
        </div>
        {warning ? <p className="mt-3 text-sm text-amber-700">{warning}</p> : null}
      </section>

      <section className="relative z-40 rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-medium text-slate-800">自分のポケモン</h2>
        <p className="mt-1 text-xs text-slate-500">選んだポケモンだけ計算します。複数選べます。</p>
        {party.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">パーティが未登録です。</p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {party.map((member) => {
              const on = selectedIds.includes(member.id);
              return (
                <button
                  key={member.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleMember(member.id)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left ${on ? "border-violet-600 bg-violet-600 text-white" : "border-slate-200 bg-white text-slate-800"}`}
                >
                  <PokemonSprite
                    src={member.pokemon.imageUrl}
                    fallbackSrc={member.pokemon.pokemonComUrl}
                    dexNo={member.pokemon.dexNo}
                    name={member.pokemon.nameJa}
                    size={48}
                  />
                  <div>
                    <div className="text-sm font-medium">{member.pokemon.nameJa}</div>
                    <div className="mt-0.5 flex gap-0.5">
                      {(member.pokemon.types ?? []).map((t) => (
                        <TypeIcon key={t} type={t} className="h-4" />
                      ))}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {opponents.length > 0 ? (
        <div className="relative z-40">
          <h2 className="mb-2 text-sm font-medium text-slate-800">相手</h2>
          <div className="flex flex-wrap gap-3">
            {opponents.map((o) => {
              const on = o.nameJa === activeOpponent;
              return (
                <button
                  key={o.nameJa}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setActiveOpponent(o.nameJa)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left ${on ? "border-rose-500 bg-rose-50 ring-2 ring-rose-200" : "border-slate-200 bg-white"}`}
                >
                  <PokemonSprite src={o.imageUrl} fallbackSrc={o.pokemonComUrl} dexNo={o.dexNo} name={o.nameJa} size={48} />
                  <div>
                    <div className="text-sm font-medium">{o.nameJa}</div>
                    <div className="mt-0.5 flex gap-0.5">
                      {(o.types ?? []).map((t) => (
                        <TypeIcon key={t} type={t} className="h-4" />
                      ))}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {headerBlock ? (
        <section key={headerBlock.nameJa} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div>
            <div>
              <header className="flex items-start gap-3 border-b border-slate-100 bg-slate-50 px-3 py-3 sm:gap-4 sm:px-4">
                <PokemonSprite src={headerBlock.imageUrl} fallbackSrc={headerBlock.pokemonComUrl} dexNo={headerBlock.dexNo} name={headerBlock.nameJa} size={72} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs tracking-widest text-slate-400">{side === "foe" ? "攻撃" : "VS"}</p>
                  <h2 className="text-lg font-semibold">{headerBlock.nameJa}</h2>
                  <div className="mt-1 flex gap-1">
                    {(headerBlock.types ?? []).map((t) => (
                      <TypeIcon key={t} type={t} className="h-5" />
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      aria-pressed={side === "ours"}
                      onClick={() => setSide("ours")}
                      className={`rounded-full px-3 py-1 text-xs font-medium ${side === "ours" ? "bg-violet-600 text-white" : "border border-slate-200 bg-white text-slate-700"}`}
                    >
                      自分の攻撃
                    </button>
                    <button
                      type="button"
                      aria-pressed={side === "foe"}
                      onClick={() => setSide("foe")}
                      className={`rounded-full px-3 py-1 text-xs font-medium ${side === "foe" ? "bg-rose-600 text-white" : "border border-slate-200 bg-white text-slate-700"}`}
                    >
                      相手の攻撃
                    </button>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                    {side === "ours"
                      ? "列は相手の無振り・H振り・HB特化・HD特化です。"
                      : "使用率トップ5の攻撃技です。列は無振りと、物理ならA特化、特殊ならC特化、ボディプレスはB特化です。特性は採用率1位で、受ける側は自分の登録ステータスです。"}
                  </p>
                  <DefenderAbilityBar
                    label={side === "foe" ? "特性" : "防御特性"}
                    owned={abilityBlock?.abilities ?? []}
                    mode={side === "foe" ? "all" : "defense"}
                    selected={abilityBlock ? selectedDefenderAbility(abilityBlock, defenderAbilities) : ""}
                    disabled={loading}
                    onToggle={(name) => abilityBlock && toggleDefenderAbility(abilityBlock.nameJa, name)}
                  />
                </div>
              </header>
            </div>
          </div>
          <div ref={bodyRef} className="overflow-x-hidden overflow-y-auto bg-white" style={bodyHeight ? { maxHeight: bodyHeight } : undefined}>
            {side === "foe" && !foeBlock ? (
              <p className="px-3 py-6 text-sm text-slate-400">相手からの攻撃は、プレ計算を実行すると表示されます。</p>
            ) : null}
            {activeBlock && visibleAttackers.length === 0 ? (
              <p className="px-3 py-6 text-sm text-slate-400">自分のポケモンを選んでプレ計算してください。</p>
            ) : null}
            {visibleAttackers.map((atk) => {
              const situationAttacker = side === "foe" ? foeSituationAttacker(foeBlock ?? headerBlock) : atk;
              const fieldOwner = side === "foe" ? headerBlock.nameJa : atk.nameJa;
              return (
              <article key={atk.nameJa} data-attacker-start="" className="border-t border-slate-100">
                <div className="px-3 py-3">
                  <AttackerCell poke={atk} item={atk.item} ability={atk.ability} />
                </div>
                {(atk.moves ?? []).length === 0 ? (
                  <p className="px-3 pb-3 text-xs text-slate-400">
                    {side === "foe" ? "攻撃技が見つかりません" : "攻撃技が登録されていません"}
                  </p>
                ) : (
                  (atk.moves ?? []).map((mv) => {
                    const lines = mv.lines?.length ? mv.lines : [];
                    const labels = spreadLabels(side, mv);
                    return (
                      <div key={mv.name} className="border-t border-slate-100 px-3 py-3">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <TypeIcon type={mv.type} className="h-4" />
                          <span className="font-medium">{mv.name}</span>
                          {typeof mv.usage === "number" ? (
                            <span className="text-[11px] text-slate-400">{mv.usage.toFixed(1)}%</span>
                          ) : null}
                          <TypeMultHint mult={mv.typeMult} />
                        </div>
                        <MoveSituationBar
                          move={mv}
                          attacker={situationAttacker}
                          field={{ ...DEFAULT_FIELD, ...moveFields[moveFieldKey(fieldOwner, mv.name)] }}
                          disabled={loading}
                          onToggle={(choice) => toggleSituation(fieldOwner, mv.name, choice)}
                        />
                        {lines.map((line, li) => (
                          <div key={line.label ?? li} className={`mt-3 grid gap-2 ${labels.length > 2 ? "grid-cols-2 xl:grid-cols-4" : "grid-cols-2"}`}>
                            {labels.map((s) => (
                              <div key={s} className="min-w-0">
                                <p className="mb-1 text-[11px] font-medium text-slate-400">{s}</p>
                                <DamageCell result={line.bySpread?.[s]} typeMult={mv.typeMult} label={line.label} />
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    );
                  })
                )}
              </article>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}

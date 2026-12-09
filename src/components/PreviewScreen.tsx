"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PokemonSprite } from "@/components/PokemonSprite";
import { TypeIcon } from "@/components/TypeIcon";
import { DEFAULT_FIELD, type FieldState } from "@/lib/field";
import { defensiveAbilityChoices, getAbilityEffect } from "@/lib/ability-effects";
import { getMoveEffect } from "@/lib/move-effects";
import { clearSituation, moveFieldKey, moveSituations, situationActive, type MoveSituation } from "@/lib/move-situations";
import { type AttackerBlock, type CompactResult, type DefenderBlock, type MoveSpreadRow, type PokeFace } from "@/lib/preview-types";

type Opponent = PokeFace & { id?: string };

type PartyMember = {
  id: string;
  slot: number;
  item: string;
  ability: string;
  pokemon: PokeFace;
};

const SPREADS = ["無振り", "H振り", "HB特化", "HD特化"] as const;

function spreadLabels(side: "ours" | "foe", move?: { name?: string; category?: string }) {
  if (side === "ours") return SPREADS;
  if (move?.name && getMoveEffect(move.name).offensiveStat === "def") return ["無振り", "B特化"] as const;
  return move?.category === "physical" ? (["無振り", "A特化"] as const) : (["無振り", "C特化"] as const);
}
const ATTACKER_PEEK = 72;

function legacyLines(move: MoveSpreadRow): MoveSpreadRow["lines"] {
  const legacy = move as unknown as { bySpread?: MoveSpreadRow["lines"][number]["bySpread"] };
  return legacy.bySpread ? [{ bySpread: legacy.bySpread }] : [];
}

function splitStoredPreview(results: unknown): { summary: DefenderBlock[]; incoming: DefenderBlock[] } {
  if (results && typeof results === "object" && !Array.isArray(results) && "summary" in results) {
    const wrapped = results as { summary?: unknown; incoming?: unknown };
    return { summary: asPreview(wrapped.summary), incoming: asPreview(wrapped.incoming) };
  }
  return { summary: asPreview(results), incoming: [] };
}

function asPreview(results: unknown): DefenderBlock[] {
  if (!Array.isArray(results)) return [];
  return results.flatMap((raw) => {
    if (!raw || typeof raw !== "object") return [];
    const block = raw as Partial<DefenderBlock>;
    if (!Array.isArray(block.attackers) || !block.nameJa) return [];
    return [
      {
        nameJa: block.nameJa,
        types: block.types ?? [],
        dexNo: block.dexNo ?? 0,
        imageUrl: block.imageUrl ?? "",
        pokemonComUrl: block.pokemonComUrl ?? "",
        ability: block.ability ?? block.abilities?.[0] ?? "",
        abilities: block.abilities ?? [],
        attackers: block.attackers.map((atk) => ({
          ...atk,
          types: atk?.types ?? [],
          moves: (atk?.moves ?? []).map((mv) => ({
            ...mv,
            lines: mv.lines?.length ? mv.lines : legacyLines(mv),
          })),
          item: atk?.item ?? "",
          ability: atk?.ability ?? "",
        })),
      },
    ];
  });
}

function asOpponents(raw: unknown, fallback: DefenderBlock[]): Opponent[] {
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.map((o) => ({
      ...(o as Opponent),
      types: Array.isArray((o as Opponent)?.types) ? (o as Opponent).types : [],
      nameJa: (o as Opponent)?.nameJa ?? "",
    }));
  }
  return fallback;
}

export function PreviewScreen() {
  const [fileLabel, setFileLabel] = useState("選出画面のスクショをドロップ");
  const [names, setNames] = useState("");
  const [warning, setWarning] = useState("");
  const [loading, setLoading] = useState(false);
  const [moveFields, setMoveFields] = useState<Record<string, Partial<FieldState>>>({});
  const [defenderAbilities, setDefenderAbilities] = useState<Record<string, string>>({});
  const moveFieldsRef = useRef(moveFields);
  const defenderAbilitiesRef = useRef(defenderAbilities);
  moveFieldsRef.current = moveFields;
  defenderAbilitiesRef.current = defenderAbilities;
  const [opponents, setOpponents] = useState<Opponent[]>([]);
  const [summary, setSummary] = useState<DefenderBlock[]>([]);
  const [incoming, setIncoming] = useState<DefenderBlock[]>([]);
  const [side, setSide] = useState<"ours" | "foe">("ours");
  const [party, setParty] = useState<PartyMember[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeOpponent, setActiveOpponent] = useState("");
  const [bodyHeight, setBodyHeight] = useState<number>();
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void fetch("/api/party")
      .then((r) => r.json())
      .then((data) => {
        const members = Array.isArray(data?.members) ? (data.members as PartyMember[]) : [];
        setParty(members.filter((m) => m.pokemon?.nameJa));
      })
      .catch(() => undefined);
    void fetch("/api/preview")
      .then((r) => r.json())
      .then((job) => {
        if (!job || job.error) return;
        const stored = splitStoredPreview(job.results);
        const next = stored.summary;
        if (next.length === 0) return;
        setSummary(next);
        setIncoming(stored.incoming);
        setMoveFields(collectMoveFields(next));
        setDefenderAbilities(collectDefenderAbilities(next));
        const faces = asOpponents(job.opponents, next);
        setOpponents(faces);
        setActiveOpponent((current) => current || faces[0]?.nameJa || next[0]?.nameJa || "");
      })
      .catch(() => undefined);
  }, []);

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

  const requestId = useRef(0);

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
    const id = ++requestId.current;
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
          moveFields: fields,
          defenderAbilities: abilities,
        }),
      });
      const data = await res.json();
      if (id !== requestId.current) return;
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
      if (id === requestId.current) setLoading(false);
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

function AttackerCell({ poke, item, ability }: { poke: PokeFace; item: string; ability?: string }) {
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

function selectedDefenderAbility(block: DefenderBlock, picked: Record<string, string>) {
  const owned = block.abilities ?? [];
  if (Object.prototype.hasOwnProperty.call(picked, block.nameJa)) {
    const choice = picked[block.nameJa];
    if (choice === "") return "";
    if (owned.includes(choice)) return choice;
  }
  if (block.ability && owned.includes(block.ability)) return block.ability;
  return owned[0] ?? "";
}

function collectDefenderAbilities(blocks: DefenderBlock[]) {
  const out: Record<string, string> = {};
  for (const block of blocks) {
    const owned = block.abilities ?? [];
    const fallback = owned[0] ?? "";
    const ability = block.ability ?? "";
    if (ability !== fallback && (ability === "" || owned.includes(ability))) out[block.nameJa] = ability;
  }
  return out;
}

function foeSituationAttacker(block: DefenderBlock): AttackerBlock {
  return {
    nameJa: block.nameJa,
    types: block.types ?? [],
    dexNo: block.dexNo,
    imageUrl: block.imageUrl,
    pokemonComUrl: block.pokemonComUrl,
    item: "",
    ability: block.ability,
    moves: [],
  };
}

function DefenderAbilityBar({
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

function collectMoveFields(blocks: DefenderBlock[]) {
  const out: Record<string, Partial<FieldState>> = {};
  for (const block of blocks) {
    for (const atk of block.attackers ?? []) {
      for (const mv of atk.moves ?? []) {
        if (mv.fieldPatch && Object.keys(mv.fieldPatch).length > 0) out[moveFieldKey(atk.nameJa, mv.name)] = mv.fieldPatch;
      }
    }
  }
  return out;
}

function MoveSituationBar({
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

function TypeMultHint({ mult }: { mult: number }) {
  if (mult === 0) return <p className="mt-0.5 text-[11px] text-slate-400">無効</p>;
  if (mult >= 4) return <p className="mt-0.5 text-[11px] font-medium text-rose-600">弱点×4</p>;
  if (mult >= 2) return <p className="mt-0.5 text-[11px] font-medium text-rose-600">弱点</p>;
  if (mult <= 0.25) return <p className="mt-0.5 text-[11px] text-sky-700">1/4</p>;
  if (mult <= 0.5) return <p className="mt-0.5 text-[11px] text-sky-700">いまひとつ</p>;
  return null;
}

function DamageCell({ result, typeMult, label }: { result?: CompactResult; typeMult: number; label?: string }) {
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

function koTone(ko: string, typeMult: number) {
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

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

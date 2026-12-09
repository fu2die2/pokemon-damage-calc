import type { FieldState } from "@/lib/battle/field";
import { getMoveEffect } from "@/lib/effects/moves";
import { moveFieldKey } from "@/lib/effects/situations";
import { type AttackerBlock, type DefenderBlock, type MoveSpreadRow, type PokeFace } from "@/lib/preview/types";

export type Opponent = PokeFace & { id?: string };

export type PartyMember = {
  id: string;
  slot: number;
  item: string;
  ability: string;
  pokemon: PokeFace;
};

export const SPREADS = ["無振り", "H振り", "HB特化", "HD特化"] as const;

export function spreadLabels(side: "ours" | "foe", move?: { name?: string; category?: string }) {
  if (side === "ours") return SPREADS;
  if (move?.name && getMoveEffect(move.name).offensiveStat === "def") return ["無振り", "B特化"] as const;
  return move?.category === "physical" ? (["無振り", "A特化"] as const) : (["無振り", "C特化"] as const);
}

export const ATTACKER_PEEK = 72;

export function legacyLines(move: MoveSpreadRow): MoveSpreadRow["lines"] {
  const legacy = move as unknown as { bySpread?: MoveSpreadRow["lines"][number]["bySpread"] };
  return legacy.bySpread ? [{ bySpread: legacy.bySpread }] : [];
}

export function splitStoredPreview(results: unknown): { summary: DefenderBlock[]; incoming: DefenderBlock[] } {
  if (results && typeof results === "object" && !Array.isArray(results) && "summary" in results) {
    const wrapped = results as { summary?: unknown; incoming?: unknown };
    return { summary: asPreview(wrapped.summary), incoming: asPreview(wrapped.incoming) };
  }
  return { summary: asPreview(results), incoming: [] };
}

export function asPreview(results: unknown): DefenderBlock[] {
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

export function asOpponents(raw: unknown, fallback: DefenderBlock[]): Opponent[] {
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.map((o) => ({
      ...(o as Opponent),
      types: Array.isArray((o as Opponent)?.types) ? (o as Opponent).types : [],
      nameJa: (o as Opponent)?.nameJa ?? "",
    }));
  }
  return fallback;
}

export function selectedDefenderAbility(block: DefenderBlock, picked: Record<string, string>) {
  const owned = block.abilities ?? [];
  if (Object.prototype.hasOwnProperty.call(picked, block.nameJa)) {
    const choice = picked[block.nameJa];
    if (choice === "") return "";
    if (owned.includes(choice)) return choice;
  }
  if (block.ability && owned.includes(block.ability)) return block.ability;
  return owned[0] ?? "";
}

export function collectDefenderAbilities(blocks: DefenderBlock[]) {
  const out: Record<string, string> = {};
  for (const block of blocks) {
    const owned = block.abilities ?? [];
    const fallback = owned[0] ?? "";
    const ability = block.ability ?? "";
    if (ability !== fallback && (ability === "" || owned.includes(ability))) out[block.nameJa] = ability;
  }
  return out;
}

export function foeSituationAttacker(block: DefenderBlock): AttackerBlock {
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

export function collectMoveFields(blocks: DefenderBlock[]) {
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

export function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

import type { FieldState } from "@/lib/battle/field";
import type { DefenderBlock } from "@/lib/preview/types";
import type { Opponent } from "@/components/preview/model";

export type PreviewSession = {
  fileLabel: string;
  names: string;
  warning: string;
  loading: boolean;
  moveFields: Record<string, Partial<FieldState>>;
  defenderAbilities: Record<string, string>;
  opponents: Opponent[];
  summary: DefenderBlock[];
  incoming: DefenderBlock[];
  side: "ours" | "foe";
  selectedIds: string[];
  activeOpponent: string;
  /** 前回のプレ計算結果を一度読んだあとは、ページに戻っても上書きしない。 */
  loadedJob: boolean;
};

export function initialPreview(): PreviewSession {
  return {
    fileLabel: "選出画面のスクショをドロップ",
    names: "",
    warning: "",
    loading: false,
    moveFields: {},
    defenderAbilities: {},
    opponents: [],
    summary: [],
    incoming: [],
    side: "ours",
    selectedIds: [],
    activeOpponent: "",
    loadedJob: false,
  };
}

let previewRequest = 0;

export function nextPreviewRequest() {
  previewRequest += 1;
  return previewRequest;
}

export function isCurrentPreview(id: number) {
  return id === previewRequest;
}

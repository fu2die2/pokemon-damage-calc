import type { CategoryId } from "@/components/dex/model";

export type DexSession = {
  q: string;
  pinned: string;
  moveQ: string;
  category: CategoryId;
};

export function initialDex(): DexSession {
  return {
    q: "",
    pinned: "",
    moveQ: "",
    category: "all",
  };
}

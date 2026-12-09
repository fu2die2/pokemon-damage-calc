import type { Metadata } from "next";
import { DexScreen } from "@/components/dex/DexScreen";

export const metadata: Metadata = {
  title: "種族値・技図鑑",
  description: "ポケモンチャンピオンズ参戦ポケモンの種族値、特性、覚える技を調べられます。",
};

export default function DexPage() {
  return <DexScreen />;
}

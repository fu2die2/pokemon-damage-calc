import type { Metadata } from "next";
import { CalcScreen } from "@/components/calc/CalcScreen";

export const metadata: Metadata = {
  title: "ダメージ計算",
  description: "ポケモンチャンピオンズの単発ダメージ計算。能力ポイント、持ち物、特性、天候から確定数を出します。",
};

export default function CalcPage() {
  return <CalcScreen />;
}

import type { Metadata } from "next";
import { PreviewScreen } from "@/components/preview/PreviewScreen";
export const metadata: Metadata = {
  description: "ポケモンチャンピオンズの選出プレ計算。パーティと相手の選出から、ダメージと確定数をまとめて見られます。",
};

export default function Home() {
  return <PreviewScreen />;
}

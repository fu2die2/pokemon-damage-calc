import type { Metadata } from "next";
import { PartyScreen } from "@/components/party/PartyScreen";

export const metadata: Metadata = {
  title: "パーティ",
  description: "ポケモンチャンピオンズのパーティを登録し、能力ポイントと実数値を管理します。",
};

export default function PartyPage() {
  return <PartyScreen />;
}

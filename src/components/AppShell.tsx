"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { VoiceBar } from "@/components/VoiceBar";

const NAV = [
  { href: "/", label: "選出プレ計算" },
  { href: "/party", label: "パーティ" },
  { href: "/calc", label: "単発計算" },
  { href: "/dex", label: "図鑑・用語" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex h-full overflow-hidden">
      <aside className="flex h-full w-[240px] shrink-0 flex-col overflow-auto border-r border-slate-200 bg-white">
        <div className="px-4 py-4">
          <p className="text-[11px] tracking-[0.22em] text-slate-400 uppercase">Damage Calc</p>
          <p className="mt-1 font-medium text-slate-900">ポケモン火力計算</p>
        </div>
        <nav className="mt-2 space-y-1 px-2">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`block rounded-lg px-3 py-2 text-sm transition ${
                  active ? "bg-sky-100 text-sky-900" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <p className="mt-auto px-4 pb-16 pt-4 text-xs leading-relaxed text-slate-400">
          能力ポイント・確定数・襷・珠などの専門用語を音声でも使えます。
        </p>
      </aside>
      <div className="flex h-full min-w-0 flex-1 flex-col">
        <VoiceBar />
        <main className="min-h-0 flex-1 overflow-auto p-6">{children}</main>
      </div>
    </div>
  );
}

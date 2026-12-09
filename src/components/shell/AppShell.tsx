"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdSlot } from "@/components/shell/AdSlot";
import { MasterBall } from "@/components/shell/MasterBall";
import { VoiceBar } from "@/components/voice/VoiceBar";
import { useCatalog } from "@/lib/query/catalog";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

const NAV = [
  { href: "/", label: "選出プレ計算" },
  { href: "/party", label: "パーティ" },
  { href: "/calc", label: "単発計算" },
  { href: "/dex", label: "図鑑" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  useCatalog();
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="z-30 shrink-0 border-b border-[#e24b9a]/50 bg-[#0c0a12]/85 shadow-[0_1px_0_rgba(154,69,200,0.35)] backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="flex max-w-full items-center gap-2 rounded-2xl border border-[#e24b9a]/70 bg-[#120e18] py-1.5 pl-1.5 pr-3 text-white shadow-[0_0_24px_rgba(154,69,200,0.35)] sm:gap-3 sm:pr-4"
          >
            <MasterBall className="size-9 shrink-0 sm:size-11" />
            <span className="min-w-0 leading-tight">
              <span className="block text-xs font-semibold leading-snug tracking-tight sm:text-sm">{SITE_NAME}</span>
              <span className="block text-[9px] leading-snug tracking-wide text-[#f6d5ea] sm:text-[11px] sm:tracking-[0.08em]">{SITE_TAGLINE}</span>
            </span>
          </Link>
          <nav className="flex w-full flex-wrap gap-1 rounded-full border border-[#9a45c8]/40 bg-[#120e18] p-1 sm:ml-auto sm:w-auto">
            {NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                    active
                      ? "bg-[#9a45c8] text-white shadow-[0_0_16px_rgba(226,75,154,0.55)]"
                      : "text-[#d7c6e8] hover:bg-[#2a2038] hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
        {pathname === "/calc" ? <VoiceBar /> : null}
      </header>
      <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-4 sm:px-6 sm:py-6">
        <AdSlot />
        {children}
      </main>
    </div>
  );
}

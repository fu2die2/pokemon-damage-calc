export function AdSlot() {
  return (
    <aside aria-label="広告" className="mx-auto mb-6 w-full max-w-5xl">
      <div className="overflow-hidden rounded-2xl border border-[#9a45c8]/50 bg-[#120e18]/90 shadow-[0_0_24px_rgba(154,69,200,0.2)]">
        <div className="flex items-center justify-between px-4 py-1.5">
          <span className="font-mono text-[10px] font-semibold tracking-[0.22em] text-[#e24b9a]">AD</span>
          <span className="text-[10px] font-medium tracking-wide text-[#9a88ad]">広告</span>
        </div>
        <div className="flex h-[90px] items-center justify-center border-t border-dashed border-[#9a45c8]/40 bg-[#0c0a12]/70 font-mono text-sm tracking-widest text-[#9a88ad]">
          広告枠
        </div>
      </div>
    </aside>
  );
}

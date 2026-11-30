"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { TypeIcon } from "@/components/TypeIcon";

type MoveOption = { nameJa: string; type?: string };

export function MoveSelect({
  value,
  options,
  placeholder,
  onChange,
}: {
  value: string;
  options: MoveOption[];
  placeholder: string;
  onChange: (nameJa: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const selected = options.find((m) => m.nameJa === value);
  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return options;
    return options.filter((m) => m.nameJa.includes(q));
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => {
          setOpen((v) => !v);
          setQuery("");
        }}
        className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 py-2 text-left text-sm"
      >
        {selected ? (
          <>
            <TypeIcon type={selected.type} className="h-[18px]" />
            <span className="min-w-0 flex-1 truncate">{selected.nameJa}</span>
          </>
        ) : (
          <span className="text-slate-400">{placeholder}</span>
        )}
        <span className="ml-auto text-[10px] text-slate-400">{open ? "▲" : "▼"}</span>
      </button>
      {open ? (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="技名で絞り込み"
            className="w-full border-b border-slate-100 px-2 py-1.5 text-sm outline-none"
          />
          <ul id={listId} role="listbox" className="max-h-56 overflow-auto py-1">
            <li>
              <button
                type="button"
                className={`flex w-full items-center gap-2 px-2 py-1.5 text-left text-sm hover:bg-slate-50 ${!value ? "bg-sky-50" : ""}`}
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
              >
                <span className="text-slate-400">{placeholder}</span>
              </button>
            </li>
            {filtered.map((mv) => (
              <li key={mv.nameJa}>
                <button
                  type="button"
                  role="option"
                  aria-selected={mv.nameJa === value}
                  className={`flex w-full items-center gap-2 px-2 py-1.5 text-left text-sm hover:bg-slate-50 ${
                    mv.nameJa === value ? "bg-sky-50" : ""
                  }`}
                  onClick={() => {
                    onChange(mv.nameJa);
                    setOpen(false);
                  }}
                >
                  <TypeIcon type={mv.type} className="h-[18px]" />
                  <span className="min-w-0 truncate">{mv.nameJa}</span>
                </button>
              </li>
            ))}
            {filtered.length === 0 ? <li className="px-2 py-2 text-xs text-slate-400">一致する技がありません</li> : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

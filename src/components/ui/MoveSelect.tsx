"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { TypeIcon } from "@/components/ui/TypeIcon";
import { hira } from "@/lib/voice/kana";

type MoveOption = { nameJa: string; type?: string; usage?: number };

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
  const selected = options.find((move) => move.nameJa === value);
  const [text, setText] = useState(selected?.nameJa ?? "");
  const [open, setOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    setText(selected?.nameJa ?? "");
    setDirty(false);
  }, [selected?.nameJa, value]);

  const visible = useMemo(() => {
    const withBlank: MoveOption[] = [{ nameJa: "" }, ...options];
    if (!dirty) {
      // 覚える技はそのまま全部出す。技カタログ全体のときだけ先頭に絞る。
      const limit = options.length <= 120 ? withBlank.length : 41;
      const head = withBlank.slice(0, limit);
      if (value && !head.some((move) => move.nameJa === value)) {
        const current = options.find((move) => move.nameJa === value);
        if (current) return [current, ...head.slice(0, limit - 1)];
      }
      return head;
    }
    const query = hira(text);
    if (!query) return withBlank.slice(0, 41);
    return options
      .filter((move) => hira(move.nameJa).includes(query))
      .sort((a, b) => {
        const left = hira(a.nameJa).startsWith(query) ? 0 : 1;
        const right = hira(b.nameJa).startsWith(query) ? 0 : 1;
        return left - right || (b.usage ?? -1) - (a.usage ?? -1) || a.nameJa.localeCompare(b.nameJa, "ja");
      })
      .slice(0, 40);
  }, [dirty, options, text, value]);

  useEffect(() => {
    if (!open) return;
    if (dirty) {
      setActive(0);
      return;
    }
    const selectedIndex = visible.findIndex((move) => move.nameJa === value);
    setActive(selectedIndex >= 0 ? selectedIndex : 0);
  }, [dirty, open, text, value, visible]);

  useEffect(() => {
    if (!open) return;
    function onDoc(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  function commit(nameJa: string) {
    const move = options.find((entry) => entry.nameJa === nameJa);
    setText(move?.nameJa ?? "");
    setDirty(false);
    setOpen(false);
    if (nameJa !== value) onChange(nameJa);
  }

  return (
    <div ref={rootRef} className="relative">
      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 py-2 focus-within:border-slate-400">
        <TypeIcon type={selected?.type} className="h-[18px]" />
        <input
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          value={text}
          placeholder={placeholder}
          onFocus={(event) => {
            setOpen(true);
            setDirty(false);
            event.currentTarget.select();
          }}
          onBlur={() => {
            window.setTimeout(() => {
              if (!rootRef.current?.contains(document.activeElement)) {
                const query = hira(text);
                const exact = dirty ? options.find((move) => hira(move.nameJa) === query) : undefined;
                if (exact) commit(exact.nameJa);
                else {
                  setText(selected?.nameJa ?? "");
                  setDirty(false);
                }
                setOpen(false);
              }
            }, 120);
          }}
          onChange={(event) => {
            setText(event.target.value);
            setDirty(true);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setOpen(true);
              setActive((index) => Math.min(index + 1, Math.max(visible.length - 1, 0)));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((index) => Math.max(index - 1, 0));
            } else if (event.key === "Enter" && open && visible[active]) {
              event.preventDefault();
              commit(visible[active].nameJa);
            } else if (event.key === "Escape") {
              setText(selected?.nameJa ?? "");
              setDirty(false);
              setOpen(false);
            }
          }}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
        />
        {selected?.usage != null ? <span className="shrink-0 text-[11px] tabular-nums text-slate-400">{formatUsage(selected.usage)}</span> : null}
      </div>
      {open ? (
        <ul id={listId} role="listbox" className="absolute z-30 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {visible.map((move, index) => (
            <li key={move.nameJa || "blank"}>
              <button
                type="button"
                role="option"
                aria-selected={index === active}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => commit(move.nameJa)}
                className={`flex w-full items-center gap-2 px-2 py-1.5 text-left text-sm ${index === active ? "bg-slate-100" : ""}`}
              >
                {move.nameJa ? <TypeIcon type={move.type} className="h-[18px]" /> : <span className="inline-block w-[18px]" />}
                <span className={`min-w-0 flex-1 truncate ${move.nameJa ? "" : "text-slate-400"}`}>{move.nameJa || placeholder}</span>
                {move.usage != null ? <span className="shrink-0 text-[11px] tabular-nums text-slate-400">{formatUsage(move.usage)}</span> : null}
              </button>
            </li>
          ))}
          {visible.length === 0 ? <li className="px-2 py-2 text-xs text-slate-400">一致する技がありません</li> : null}
        </ul>
      ) : null}
    </div>
  );
}

function formatUsage(usage: number) {
  return `${usage.toFixed(1)}%`;
}

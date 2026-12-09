"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { hira } from "@/lib/voice/kana";

export type SearchOption = {
  value: string;
  label: string;
  keywords?: string[];
  hint?: string;
  usage?: number;
};

export function SearchSelect({
  value,
  options,
  placeholder,
  onChange,
  disabled,
}: {
  value: string;
  options: SearchOption[];
  placeholder: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const selected = options.find((option) => option.value === value);
  const [text, setText] = useState(selected?.label ?? "");
  const [open, setOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    setText(selected?.label ?? "");
    setDirty(false);
  }, [selected?.label, value]);

  const visible = useMemo(() => {
    const limit = options.length <= 120 ? options.length : 40;
    if (!dirty) {
      const head = options.slice(0, limit);
      if (selected && !head.some((option) => option.value === value)) return [selected, ...head.slice(0, limit - 1)];
      return head;
    }
    const query = hira(text);
    if (!query) return options.slice(0, limit);
    return options
      .map((option) => ({ option, rank: matchRank(option, query) }))
      .filter((entry) => entry.rank < 3)
      .sort(
        (a, b) =>
          a.rank - b.rank ||
          (b.option.usage ?? -1) - (a.option.usage ?? -1) ||
          a.option.label.length - b.option.label.length ||
          a.option.label.localeCompare(b.option.label, "ja"),
      )
      .slice(0, 40)
      .map((entry) => entry.option);
  }, [dirty, options, selected, text, value]);

  useEffect(() => {
    if (!open) return;
    if (dirty) {
      setActive(0);
      return;
    }
    const selectedIndex = visible.findIndex((option) => option.value === value);
    setActive(selectedIndex >= 0 ? selectedIndex : 0);
  }, [dirty, open, text, value, visible]);

  useEffect(() => {
    if (!open) return;
    function onDoc(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function commit(next: string) {
    const option = options.find((entry) => entry.value === next);
    setText(option?.label ?? "");
    setDirty(false);
    setOpen(false);
    if (next !== value) onChange(next);
  }

  function finish() {
    window.setTimeout(() => {
      if (!rootRef.current?.contains(document.activeElement)) {
        const query = hira(text);
        const exact = dirty
          ? options.find((option) => hira(option.label) === query || (option.keywords ?? []).some((keyword) => hira(keyword) === query))
          : undefined;
        if (exact) commit(exact.value);
        else {
          setText(selected?.label ?? "");
          setDirty(false);
        }
        setOpen(false);
      }
    }, 120);
  }

  return (
    <div ref={rootRef} className="relative min-w-0">
      <input
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        disabled={disabled}
        value={text}
        placeholder={placeholder}
        onFocus={(event) => {
          setOpen(true);
          setDirty(false);
          event.currentTarget.select();
        }}
        onBlur={finish}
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
            commit(visible[active].value);
          } else if (event.key === "Escape") {
            setText(selected?.label ?? "");
            setDirty(false);
            setOpen(false);
          }
        }}
        className="w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm outline-none focus:border-slate-400 disabled:bg-slate-50"
      />
      {open && visible.length > 0 ? (
        <ul id={listId} role="listbox" className="absolute z-30 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {visible.map((option, index) => (
            <li key={`${option.value}-${option.label}`}>
              <button
                type="button"
                role="option"
                aria-selected={index === active}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => commit(option.value)}
                className={`flex w-full items-center gap-2 px-2 py-1.5 text-left text-sm ${index === active ? "bg-slate-100" : ""}`}
              >
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                {option.hint ? <span className="shrink-0 text-[11px] tabular-nums text-slate-400">{option.hint}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {open && dirty && visible.length === 0 ? (
        <p className="absolute z-30 mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-400 shadow-lg">一致するものがありません</p>
      ) : null}
    </div>
  );
}

function matchRank(option: SearchOption, query: string) {
  const label = hira(option.label);
  const keywords = (option.keywords ?? []).map((keyword) => hira(keyword));
  if (label === query || keywords.some((keyword) => keyword === query)) return 0;
  if (label.startsWith(query) || keywords.some((keyword) => keyword.startsWith(query))) return 1;
  if (label.includes(query) || keywords.some((keyword) => keyword.includes(query))) return 2;
  return 3;
}

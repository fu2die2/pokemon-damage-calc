"use client";

import { createContext, useCallback, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import type { Member } from "@/components/party/model";
import { initialCalc, type CalcSession } from "@/lib/session/calc";
import { initialDex, type DexSession } from "@/lib/session/dex";
import { initialParty, type PartySession } from "@/lib/session/party";
import { initialPreview, type PreviewSession } from "@/lib/session/preview";

export function assignField<T, K extends keyof T>(prev: T, key: K, value: T[K] | ((prev: T[K]) => T[K])): T {
  const nextValue = typeof value === "function" ? (value as (prev: T[K]) => T[K])(prev[key]) : value;
  if (Object.is(nextValue, prev[key])) return prev;
  return { ...prev, [key]: nextValue };
}

type FieldSetter<T> = <K extends keyof T>(key: K, value: T[K] | ((prev: T[K]) => T[K])) => void;

type CalcContextValue = CalcSession & { setCalc: FieldSetter<CalcSession> };
type PreviewContextValue = PreviewSession & {
  setPreview: FieldSetter<PreviewSession>;
  updatePreview: Dispatch<SetStateAction<PreviewSession>>;
};
type PartyContextValue = PartySession & {
  setPartyMembers: (value: Member[] | ((prev: Member[]) => Member[])) => void;
  updateParty: Dispatch<SetStateAction<PartySession>>;
};
type DexContextValue = DexSession & {
  setDex: FieldSetter<DexSession>;
  updateDex: Dispatch<SetStateAction<DexSession>>;
};

const CalcContext = createContext<CalcContextValue | null>(null);
const PreviewContext = createContext<PreviewContextValue | null>(null);
const PartyContext = createContext<PartyContextValue | null>(null);
const DexContext = createContext<DexContextValue | null>(null);

function useBound<T>(initial: () => T) {
  const [state, setState] = useState(initial);
  const setField = useCallback<FieldSetter<T>>((key, value) => {
    setState((prev) => assignField(prev, key, value));
  }, []);
  return { state, setField, setState };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const calc = useBound(initialCalc);
  const preview = useBound(initialPreview);
  const party = useBound(initialParty);
  const dex = useBound(initialDex);

  const setPartyMembers = useCallback((value: Member[] | ((prev: Member[]) => Member[])) => {
    party.setState((prev) => ({
      hydrated: true,
      members: typeof value === "function" ? value(prev.members) : value,
    }));
  }, [party.setState]);

  const calcValue = useMemo<CalcContextValue>(
    () => ({ ...calc.state, setCalc: calc.setField }),
    [calc.state, calc.setField],
  );
  const previewValue = useMemo<PreviewContextValue>(
    () => ({ ...preview.state, setPreview: preview.setField, updatePreview: preview.setState }),
    [preview.state, preview.setField, preview.setState],
  );
  const partyValue = useMemo<PartyContextValue>(
    () => ({ ...party.state, setPartyMembers, updateParty: party.setState }),
    [party.state, party.setState, setPartyMembers],
  );
  const dexValue = useMemo<DexContextValue>(
    () => ({ ...dex.state, setDex: dex.setField, updateDex: dex.setState }),
    [dex.state, dex.setField, dex.setState],
  );

  return (
    <CalcContext.Provider value={calcValue}>
      <PreviewContext.Provider value={previewValue}>
        <PartyContext.Provider value={partyValue}>
          <DexContext.Provider value={dexValue}>{children}</DexContext.Provider>
        </PartyContext.Provider>
      </PreviewContext.Provider>
    </CalcContext.Provider>
  );
}

export function useCalcSession() {
  const ctx = useContext(CalcContext);
  if (!ctx) throw new Error("useCalcSession は SessionProvider の中で使ってください");
  return ctx;
}

export function usePreviewSession() {
  const ctx = useContext(PreviewContext);
  if (!ctx) throw new Error("usePreviewSession は SessionProvider の中で使ってください");
  return ctx;
}

export function usePartySession() {
  const ctx = useContext(PartyContext);
  if (!ctx) throw new Error("usePartySession は SessionProvider の中で使ってください");
  return ctx;
}

export function useDexSession() {
  const ctx = useContext(DexContext);
  if (!ctx) throw new Error("useDexSession は SessionProvider の中で使ってください");
  return ctx;
}

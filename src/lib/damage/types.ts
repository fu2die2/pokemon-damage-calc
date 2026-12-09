import type { FieldState } from "@/lib/battle/field";

export type StabMode = "auto" | "on" | "off" | "none";

export type CalcOptions = {
  stab?: StabMode;
  field?: FieldState;
};

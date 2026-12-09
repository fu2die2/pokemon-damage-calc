import { DEFAULT_FIELD, type FieldState } from "@/lib/battle/field";
import type { Stats } from "@/lib/battle/types";
import { EMPTY_POINTS, ZERO_STAGES, type CalcPayload } from "@/components/calc/model";

export type CalcSession = {
  attacker: string;
  defender: string;
  move: string;
  attackerPoints: Stats;
  defenderPoints: Stats;
  attackerNature: string;
  defenderNature: string;
  attackerAbility: string;
  defenderAbility: string;
  attackerItem: string;
  defenderItem: string;
  attackerStages: Stats;
  defenderStages: Stats;
  field: FieldState;
  payload: CalcPayload | null;
  error: string;
  loading: boolean;
};

export function initialCalc(): CalcSession {
  return {
    attacker: "",
    defender: "",
    move: "",
    attackerPoints: { ...EMPTY_POINTS },
    defenderPoints: { ...EMPTY_POINTS },
    attackerNature: "",
    defenderNature: "",
    attackerAbility: "",
    defenderAbility: "",
    attackerItem: "",
    defenderItem: "",
    attackerStages: { ...ZERO_STAGES },
    defenderStages: { ...ZERO_STAGES },
    field: { ...DEFAULT_FIELD },
    payload: null,
    error: "",
    loading: false,
  };
}

let calcRequest = 0;

export function nextCalcRequest() {
  calcRequest += 1;
  return calcRequest;
}

export function isCurrentCalc(id: number) {
  return id === calcRequest;
}

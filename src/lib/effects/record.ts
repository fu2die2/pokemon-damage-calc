import effects from "@/data/move-effects.json";
import { describeMoveEffect } from "@/lib/effects/move-text";
import type { MoveEffect } from "@/lib/effects/moves";


const TABLE = effects as Record<string, MoveEffect>;

export function moveEffectFields(nameJa: string) {
  const fx = TABLE[nameJa];
  if (!fx) {
    return {
      contact: false,
      punch: false,
      pulse: false,
      sound: false,
      bite: false,
      slicing: false,
      wind: false,
      bullet: false,
      recoil: false,
      offensiveStat: "",
      defensiveStat: "",
      offensivePokemon: "",
      hitsMin: 1,
      hitsMax: 1,
      powerRule: "",
      effectJa: "",
    };
  }
  return {
    contact: fx.contact,
    punch: fx.punch,
    pulse: fx.pulse,
    sound: fx.sound,
    bite: fx.bite,
    slicing: fx.slicing,
    wind: fx.wind,
    bullet: fx.bullet,
    recoil: fx.recoil,
    offensiveStat: fx.offensiveStat ?? "",
    defensiveStat: fx.defensiveStat ?? "",
    offensivePokemon: fx.offensivePokemon ?? "",
    hitsMin: fx.hitsMin,
    hitsMax: fx.hitsMax,
    powerRule: fx.powerRule ?? "",
    effectJa: describeMoveEffect(fx),
  };
}

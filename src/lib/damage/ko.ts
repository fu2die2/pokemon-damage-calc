/** 乱数1発のときだけ、16通りのうちHPを超える割合を返す。 */
export function ohkoChance(rolls: number[], hp: number, ko: string) {
  if (ko !== "乱数1発" || hp <= 0 || rolls.length === 0) return null;
  const hits = rolls.filter((damage) => damage >= hp).length;
  return Math.round((hits / rolls.length) * 1000) / 10;
}

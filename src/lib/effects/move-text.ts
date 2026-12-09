const RULE_JA: Record<string, string> = {
  lastrespects: "味方の瀕死1体につき威力が50上がる（最大300）。",
  ragefist: "自分が攻撃を受けた回数×50、威力が上がる（最大350）。",
  heavyslam: "自分と相手の体重差で威力が変わる。",
  lowkick: "相手が重いほど威力が上がる。",
  electroball: "相手より素早さが高いほど威力が上がる。",
  gyroball: "相手より素早さが低いほど威力が上がる。",
  storedpower: "自分の能力ランクが上がっているほど威力が上がる。",
  acrobatics: "持ち物がないと威力が2倍になる。",
  weatherball: "天候があるとタイプが変わり、威力が2倍になる。",
  terrainpulse: "フィールドがあるとタイプが変わり、威力が2倍になる。",
  risingvoltage: "エレキフィールドの相手には威力が2倍になる。",
  psyblade: "エレキフィールドだと威力が1.5倍になる。",
  hydrosteam: "にほんばれでも威力が下がらず、1.5倍になる。",
  expandingforce: "サイコフィールドだと威力が1.5倍になる。",
  mistyexplosion: "ミストフィールドだと威力が1.5倍になる。",
  eruption: "自分の残りHPが多いほど威力が上がる。",
  flail: "自分の残りHPが少ないほど威力が上がる。",
  crushgrip: "相手の残りHPが多いほど威力が上がる。",
  hardpress: "相手の残りHPが多いほど威力が上がる。",
  tripleaxel: "3回連続で攻撃し、ヒットごとに威力が20→40→60と上がる。",
  triplekick: "3回連続で攻撃し、ヒットごとに威力が10→20→30と上がる。",
  knockoff: "相手の持ち物を失わせ、持ち物があるときは威力が1.5倍になる。",
  facade: "自分がどく・まひ・やけどなら威力が2倍になる。",
  brine: "相手のHPが半分以下なら威力が2倍になる。",
  venoshock: "相手がどく状態なら威力が2倍になる。",
  hex: "相手が状態異常なら威力が2倍になる。",
  solarhalf: "雨・砂・雪だと威力が半減する。",
  collision: "効果抜群のときに威力が上がる。",
  payback: "相手より後に攻撃すると威力が2倍になる。",
  revenge: "そのターンに相手からダメージを受けていると威力が2倍になる。",
  boltbeak: "相手より先に攻撃すると威力が2倍になる。",
  punishment: "相手の能力ランクが上がっているほど威力が上がる。",
  watershuriken: "2〜5回連続で攻撃する。",
  superfang: "相手の残りHPの半分のダメージを与える。",
  level: "自分のレベルと同じ固定ダメージを与える。",
  fixed40: "40の固定ダメージを与える。",
  fixed20: "20の固定ダメージを与える。",
  endeavor: "相手のHPを自分と同じにする。",
  finalgambit: "自分のHPと同じダメージを与えてひんしになる。",
  steelroller: "フィールドがないと失敗する。",
  lashout: "そのターンに能力が下がっていると威力が2倍になる。",
};

export function describeMoveEffect(fx: {
  hitsMin: number;
  hitsMax: number;
  powerRule?: string | null;
  offensiveStat?: string | null;
  defensiveStat?: string | null;
  offensivePokemon?: string | null;
}): string {
  const parts: string[] = [];
  if (fx.offensiveStat === "def") parts.push("自分の防御の数値を攻撃の代わりに使う。");
  if (fx.offensivePokemon === "target") parts.push("相手の攻撃の数値を使ってダメージを与える。");
  if (fx.defensiveStat === "def") parts.push("相手の特防ではなく防御でダメージ計算する。");
  if (fx.defensiveStat === "spd") parts.push("相手の防御ではなく特防でダメージ計算する。");
  if (fx.powerRule && RULE_JA[fx.powerRule]) parts.push(RULE_JA[fx.powerRule]);
  if (fx.hitsMax > 1) {
    if (fx.powerRule !== "tripleaxel" && fx.powerRule !== "triplekick" && fx.powerRule !== "watershuriken") {
      parts.push(fx.hitsMin === fx.hitsMax ? `${fx.hitsMax}回連続で攻撃する。` : `${fx.hitsMin}〜${fx.hitsMax}回連続で攻撃する。`);
    }
  }
  return parts.join("");
}

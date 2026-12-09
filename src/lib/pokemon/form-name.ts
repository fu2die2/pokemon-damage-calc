/** PokeAPI の種族名にフォルムを付けて、計算・検索で一意にする。 */

function formTag(slug: string) {
  if (slug.includes("curly")) return "そったすがた";
  if (slug.includes("droopy")) return "たれたすがた";
  if (slug.includes("stretchy")) return "のびたすがた";
  return "";
}

export function championsDisplayName(slug: string, speciesJa: string) {
  if (slug.endsWith("-mega-x")) return `メガ${speciesJa}X`;
  if (slug.endsWith("-mega-y")) return `メガ${speciesJa}Y`;
  if (slug.endsWith("-mega-z")) return `メガ${speciesJa}Z`;
  if (slug.includes("-mega")) {
    const tag = formTag(slug);
    return tag ? `メガ${speciesJa}（${tag}）` : `メガ${speciesJa}`;
  }
  if (slug.includes("battle-bond")) return `${speciesJa}（きずなへんげ）`;
  if (slug.includes("-alola")) return `${speciesJa}（アローラ）`;
  if (slug.includes("-hisui")) return `${speciesJa}（ヒスイ）`;
  if (slug.includes("-galar")) return `${speciesJa}（ガラル）`;
  if (slug.includes("paldea-combat")) return `${speciesJa}（パルデア・コンバット）`;
  if (slug.includes("paldea-blaze")) return `${speciesJa}（パルデア・ブレイズ）`;
  if (slug.includes("paldea-aqua")) return `${speciesJa}（パルデア・ウォーター）`;
  if (slug.endsWith("-heat")) return `ヒート${speciesJa}`;
  if (slug.endsWith("-wash")) return `ウォッシュ${speciesJa}`;
  if (slug.endsWith("-frost")) return `フロスト${speciesJa}`;
  if (slug.endsWith("-fan")) return `スピン${speciesJa}`;
  if (slug.endsWith("-mow")) return `カット${speciesJa}`;
  if (slug.includes("midday")) return `${speciesJa}（まひる）`;
  if (slug.includes("midnight")) return `${speciesJa}（まよなか）`;
  if (slug.includes("dusk")) return `${speciesJa}（たそがれ）`;
  if (slug.includes("green-plumage")) return `${speciesJa}（グリーン）`;
  if (slug.includes("blue-plumage")) return `${speciesJa}（ブルー）`;
  if (slug.includes("yellow-plumage")) return `${speciesJa}（イエロー）`;
  if (slug.includes("white-plumage")) return `${speciesJa}（ホワイト）`;
  if (slug.includes("amped")) return `${speciesJa}（ハイ）`;
  if (slug.includes("low-key")) return `${speciesJa}（ロー）`;
  if (slug.includes("male") && !slug.includes("female")) return `${speciesJa}（オス）`;
  if (slug.includes("female")) return `${speciesJa}（メス）`;
  if (slug.includes("hero")) return `${speciesJa}（マイティ）`;
  if (slug.includes("zero")) return `${speciesJa}（ナイーブ）`;
  if (slug.includes("eternal")) return `${speciesJa}（えいえんのはな）`;
  if (slug.includes("blade")) return `${speciesJa}（ブレード）`;
  if (slug.includes("shield")) return `${speciesJa}（シールド）`;
  if (slug.includes("curly")) return `${speciesJa}（そったすがた）`;
  if (slug.includes("droopy")) return `${speciesJa}（たれたすがた）`;
  if (slug.includes("stretchy")) return `${speciesJa}（のびたすがた）`;
  return speciesJa;
}

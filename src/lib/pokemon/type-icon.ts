/** ポケモンチャンピオンズ公式タイプ画像（PokeAPI 経由のゲーム内アイコン）。 */

export const TYPE_ICON_ID: Record<string, number> = {
  ノーマル: 1,
  かくとう: 2,
  ひこう: 3,
  どく: 4,
  じめん: 5,
  いわ: 6,
  むし: 7,
  ゴースト: 8,
  はがね: 9,
  ほのお: 10,
  みず: 11,
  くさ: 12,
  でんき: 13,
  エスパー: 14,
  こおり: 15,
  ドラゴン: 16,
  あく: 17,
  フェアリー: 18,
};

export function typeIconSrc(type: string | undefined) {
  if (!type) return undefined;
  const id = TYPE_ICON_ID[type];
  if (!id) return undefined;
  return `/types/${id}.png`;
}

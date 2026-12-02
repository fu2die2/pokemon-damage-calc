/**
 * 図鑑 slug を Champions Battle Data の Showdown ID に揃える。
 * メガは元の姿の採用率を使う。データが無い種族はそのままの ID になり、取得側で空になる。
 */
export function showdownId(slug: string) {
  let form = slug.replace(/-mega(?:-[xyz])?$/, "");
  form = form.replace(/-breed$/, "");
  form = form.replace(/-male$/, "");
  form = form.replace(/-female$/, "f");
  form = form.replace(/-average$/, "");
  form = form.replace(/-disguised$/, "");
  form = form.replace(/-full-belly$/, "");
  form = form.replace(/-family-of-four$/, "");
  form = form.replace(/-midday$/, "");
  form = form.replace(/-zero$/, "");
  form = form.replace(/-hero$/, "");
  form = form.replace(/-shield$/, "");
  form = form.replace(/-blade$/, "");
  form = form.replace(/-amped$/, "");
  form = form.replace(/-(green|blue|white)-plumage$/, "");
  if (form === "squawkabilly-yellow-plumage") form = "squawkabillyyellow";
  if (form === "vivillon") form = "vivillonfancy";
  return form.replace(/[^a-z0-9]/g, "");
}

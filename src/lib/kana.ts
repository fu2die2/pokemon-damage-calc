/** カタカナをひらがなに揃え、空白を除く。入力補完の照合に使う。 */
export function hira(text: string) {
  return text.replace(/\s+/g, "").replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60)).toLowerCase();
}

import path from "path";
import { builder } from "kuromoji";

type Token = { surface_form: string; reading?: string };
type Tokenizer = { tokenize: (text: string) => Token[] };

let tokenizer: Tokenizer | null = null;
let ready: Promise<void> | null = null;

const cache = new Map<string, string>();

/** ポケモンの言い方と一般辞書の読みが違う漢字。 */
const SURFACE_READING: Record<string, string> = {
  火傷: "ヤケド",
  麻痺: "マヒ",
  猛毒: "モウドク",
  眠り: "ネムリ",
  氷: "コオリ",
  雪: "ユキ",
  雨: "アメ",
  砂: "スナ",
};

const KANJI = /[\u3400-\u9FFF]/;

/** 辞書を読んでから foldVoice を使う。 */
export function ensureVoiceFold() {
  if (!ready) {
    ready = new Promise((resolve) => {
      builder({ dicPath: path.join(process.cwd(), "node_modules/kuromoji/dict") }).build((error, built) => {
          if (!error && built) tokenizer = built;
          resolve();
        });
    });
  }
  return ready;
}

/** ひらがな・カタカナ・漢字を同じカタカナの読みへ揃える。 */
export function foldVoice(raw: string) {
  const key = raw.normalize("NFKC").replace(/\s+/g, "").replace(/＋/g, "+").replace(/[－−]/g, "-");
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const folded = finish(readKanji(toKatakana(key)));
  cache.set(key, folded);
  if (cache.size > 4000) cache.clear();
  return folded;
}

function toKatakana(text: string) {
  return text.replace(/[ぁ-ゖ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0x60));
}

function readKanji(text: string) {
  if (!tokenizer || !KANJI.test(text)) return text;
  const tokens = tokenizer.tokenize(text);
  let out = "";
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (!KANJI.test(token.surface_form)) {
      out += token.surface_form;
      continue;
    }
    const reading = SURFACE_READING[token.surface_form] || token.reading || token.surface_form;
    out += reading;
    let eaten = "";
    let j = i + 1;
    while (j < tokens.length && !KANJI.test(tokens[j].surface_form)) {
      const next = eaten + tokens[j].surface_form;
      if (!reading.endsWith(next)) break;
      eaten = next;
      j += 1;
    }
    if (eaten) i = j - 1;
  }
  return out;
}

function finish(text: string) {
  return stretch(text).replace(/トッコウ/g, "トクコウ").replace(/トッカ/g, "トクカ");
}

/** 長音「ー」を母音に開く。カイリュー と かいりゅう を同じにする。 */
function stretch(text: string) {
  let out = "";
  for (const ch of text) {
    if (ch !== "ー") {
      out += ch;
      continue;
    }
    const vowel = previousVowel(out);
    out += vowel ?? "ー";
  }
  return out;
}

function previousVowel(text: string) {
  for (let i = text.length - 1; i >= 0; i -= 1) {
    const vowel = vowelOf(text[i]);
    if (vowel) return vowel;
  }
  return null;
}

function vowelOf(ch: string) {
  const vowel: Record<string, string> = {
    ア: "ア", ィ: "イ", イ: "イ", ゥ: "ウ", ウ: "ウ", ェ: "エ", エ: "エ", ォ: "ウ", オ: "ウ", ヴ: "ウ",
    カ: "ア", キ: "イ", ク: "ウ", ケ: "エ", コ: "ウ",
    ガ: "ア", ギ: "イ", グ: "ウ", ゲ: "エ", ゴ: "ウ",
    サ: "ア", シ: "イ", ス: "ウ", セ: "エ", ソ: "ウ",
    ザ: "ア", ジ: "イ", ズ: "ウ", ゼ: "エ", ゾ: "ウ",
    タ: "ア", チ: "イ", ツ: "ウ", テ: "エ", ト: "ウ",
    ダ: "ア", ヂ: "イ", ヅ: "ウ", デ: "エ", ド: "ウ",
    ナ: "ア", ニ: "イ", ヌ: "ウ", ネ: "エ", ノ: "ウ",
    ハ: "ア", ヒ: "イ", フ: "ウ", ヘ: "エ", ホ: "ウ",
    バ: "ア", ビ: "イ", ブ: "ウ", ベ: "エ", ボ: "ウ",
    パ: "ア", ピ: "イ", プ: "ウ", ペ: "エ", ポ: "ウ",
    マ: "ア", ミ: "イ", ム: "ウ", メ: "エ", モ: "ウ",
    ヤ: "ア", ユ: "ウ", ヨ: "ウ",
    ャ: "ア", ュ: "ウ", ョ: "ウ",
    ラ: "ア", リ: "イ", ル: "ウ", レ: "エ", ロ: "ウ",
    ワ: "ア", ヲ: "ウ",
    ァ: "ア",
  };
  return vowel[ch] ?? null;
}

import { GoogleGenerativeAI } from "@google/generative-ai";

export function hasGeminiKey() {
  return Boolean(process.env.GEMINI_API_KEY);
}

/** 選出画面スクショからポケモン名（日本語）を抽出する。 */
export async function extractPokemonFromImage(base64: string, mimeType: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY がありません");
  }
  const modelName = process.env.GEMINI_MODEL ?? "gemini-2.0-flash";
  const client = new GoogleGenerativeAI(apiKey);
  const model = client.getGenerativeModel({
    model: modelName,
    generationConfig: { temperature: 0, responseMimeType: "application/json" },
  });
  const result = await model.generateContent([
    {
      text: `これは Pokémon Champions の選出画面（チームプレビュー）のスクリーンショットです。
写っているポケモンの日本語名を最大6体、JSONで返してください。
形式: {"names":["カイリュー","ガブリアス"]}
ニックネームではなく種族名。メガシンカしていればメガ名（例: メガカイリュー）。フォルムは分かる範囲で（例: ウォッシュロトム）。
Champions に出ないポケモン名は返さないでください。
写っていないなら空配列。説明文は不要。`,
    },
    {
      inlineData: {
        mimeType,
        data: base64.replace(/^data:[^;]+;base64,/, ""),
      },
    },
  ]);
  const text = result.response.text();
  const parsed = JSON.parse(text) as { names?: string[] };
  return Array.isArray(parsed.names) ? parsed.names.filter((n) => typeof n === "string") : [];
}

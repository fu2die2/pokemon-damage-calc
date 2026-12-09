import { extractPokemonFromImage, hasGeminiKey } from "@/lib/ai/gemini";
import { findPokemonByName } from "@/lib/pokemon/lookup";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = (await request.json()) as { image?: string; mimeType?: string };
  if (!body.image) {
    return NextResponse.json({ error: "画像がありません" }, { status: 400 });
  }
  if (!hasGeminiKey()) {
    return NextResponse.json({
      names: [],
      warning: "GEMINI_API_KEY 未設定のため画像認識できません。名前を手入力または音声で指定してください。",
    });
  }
  try {
    const names = await extractPokemonFromImage(body.image, body.mimeType ?? "image/png");
    const resolved = [];
    for (const name of names) {
      const poke = await findPokemonByName(name);
      resolved.push({ raw: name, matched: poke?.nameJa ?? null, id: poke?.id ?? null });
    }
    return NextResponse.json({ names, resolved, hasKey: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

function normalize(text: string) {
  return text.replace(/\s+/g, "");
}

/** 長い名前優先で、本文に出てきた順に拾う。 */
function findInOrder(haystack: string, dictionary: Array<{ canonical: string; aliases: string[] }>) {
  const found: { index: number; canonical: string; length: number }[] = [];
  for (const entry of dictionary) {
    for (const alias of [entry.canonical, ...entry.aliases].sort((a, b) => b.length - a.length)) {
      if (!alias) continue;
      let from = 0;
      while (from < haystack.length) {
        const index = haystack.indexOf(alias, from);
        if (index < 0) break;
        const overlap = found.some((hit) => index < hit.index + hit.length && index + alias.length > hit.index);
        if (!overlap) {
          found.push({ index, canonical: entry.canonical, length: alias.length });
        }
        from = index + alias.length;
      }
    }
  }
  found.sort((a, b) => a.index - b.index);
  return [...new Set(found.map((f) => f.canonical))];
}

export async function POST(request: Request) {
  const body = (await request.json()) as { text?: string };
  if (!body.text) {
    return NextResponse.json({ error: "テキストが空です" }, { status: 400 });
  }
  const text = normalize(body.text);
  const [pokemon, moves, spreads, items] = await Promise.all([
    prisma.pokemon.findMany(),
    prisma.move.findMany(),
    prisma.evSpread.findMany(),
    prisma.item.findMany(),
  ]);

  const pokeHits = findInOrder(
    text,
    pokemon.map((p) => ({ canonical: p.nameJa, aliases: p.aliases })),
  );
  const moveHits = findInOrder(
    text,
    moves.map((m) => ({ canonical: m.nameJa, aliases: m.aliases })),
  );
  const spreadHits = findInOrder(
    text,
    spreads.map((s) => ({ canonical: s.nameJa, aliases: s.aliases })),
  );
  const itemHits = findInOrder(
    text,
    items.map((i) => ({ canonical: i.nameJa, aliases: i.aliases })),
  );

  const move = moveHits[0];
  const unique = pokeHits;
  let action: "calc" | "preview" | "party" | "unknown" = "unknown";
  if (/選出|プレビュー|スクショ|相手は/.test(text) || (unique.length >= 3 && !move)) action = "preview";
  else if (/パーティ/.test(text)) action = "party";
  else if (move && unique.length >= 2) action = "calc";
  else if (/ダメージ|計算|確定|乱数|火力/.test(text)) action = "calc";

  return NextResponse.json({
    raw: body.text,
    attacker: unique[0],
    defender: unique[1],
    move,
    spread: spreadHits[0],
    item: itemHits[0],
    opponents: unique,
    action,
  });
}

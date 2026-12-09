import { prisma } from "@/lib/db/client";
import { NextResponse } from "next/server";

// 画面の保存先はブラウザのローカルストレージ。アカウント機能までこのAPIは残す。

function clampAp(value: number) {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (value <= 32) return Math.floor(value);
  if (value >= 252) return 32;
  if (value === 4 || value === 6) return 2;
  return Math.min(32, Math.round(value / 8));
}

export async function GET() {
  const party =
    (await prisma.party.findFirst({
      include: { members: { include: { pokemon: true }, orderBy: { slot: "asc" } } },
      orderBy: { createdAt: "asc" },
    })) ??
    (await prisma.party.create({
      data: { name: "メインパーティ" },
      include: { members: { include: { pokemon: true } } },
    }));
  return NextResponse.json(party);
}

type MemberInput = {
  slot: number;
  pokemonId: string;
  item?: string;
  ability?: string;
  nature?: string;
  teraType?: string;
  hpEv?: number;
  atkEv?: number;
  defEv?: number;
  spaEv?: number;
  spdEv?: number;
  speEv?: number;
  moves?: string[];
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { name?: string; members: MemberInput[] };
    const existing = await prisma.party.findFirst({ orderBy: { createdAt: "asc" } });
    const party = existing
      ? await prisma.party.update({ where: { id: existing.id }, data: { name: body.name ?? existing.name } })
      : await prisma.party.create({ data: { name: body.name ?? "メインパーティ" } });

    await prisma.partyMember.deleteMany({ where: { partyId: party.id } });
    const rows = (body.members ?? []).filter((m) => m.pokemonId);
    if (rows.length) {
      await prisma.partyMember.createMany({
        data: rows.map((m) => ({
          partyId: party.id,
          slot: Number(m.slot),
          pokemonId: m.pokemonId,
          item: m.item ?? "",
          ability: m.ability ?? "",
          nature: m.nature ?? "まじめ",
          teraType: m.teraType ?? "",
          hpEv: clampAp(Number(m.hpEv) || 0),
          atkEv: clampAp(Number(m.atkEv) || 0),
          defEv: clampAp(Number(m.defEv) || 0),
          spaEv: clampAp(Number(m.spaEv) || 0),
          spdEv: clampAp(Number(m.spdEv) || 0),
          speEv: clampAp(Number(m.speEv) || 0),
          moves: (m.moves ?? []).filter((name) => name),
        })),
      });
    }

    const saved = await prisma.party.findUniqueOrThrow({
      where: { id: party.id },
      include: { members: { include: { pokemon: true }, orderBy: { slot: "asc" } } },
    });
    return NextResponse.json(JSON.parse(JSON.stringify(saved)));
  } catch (error) {
    const message = error instanceof Error ? error.message : "保存に失敗しました";
    console.error("POST /api/party", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

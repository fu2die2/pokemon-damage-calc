import { itemUsageFromRows } from "@/lib/usage/items";
import { moveUsageFromRows, type UsageRow } from "@/lib/usage/moves";
import { prisma } from "@/lib/db/client";
import { showdownId } from "@/lib/usage/showdown-id";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function loadItemIds() {
  return prisma.item
    .findMany({ select: { slug: true, nameJa: true } })
    .then((rows) => new Map(rows.map((row) => [row.slug.replace(/-/g, ""), row.nameJa])));
}

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("slug")?.trim() ?? "";
  const id = slug ? showdownId(slug) : "";
  if (!id) return NextResponse.json({ slug, showdownId: "", moves: {}, items: {} });

  const upstream = await fetch(`https://championsbattledata.com/api/battle/Doubles/${encodeURIComponent(id)}`, {
    next: { revalidate: 60 * 60 * 6 },
  });
  if (!upstream.ok) return NextResponse.json({ slug, showdownId: id, moves: {}, items: {} });

  const body = (await upstream.json()) as { rows?: UsageRow[] };
  const rows = body.rows ?? [];
  const ids = await loadItemIds().catch(() => new Map<string, string>());
  return NextResponse.json({
    slug,
    showdownId: id,
    format: "Doubles",
    moves: moveUsageFromRows(rows),
    items: itemUsageFromRows(rows, ids),
  });
}

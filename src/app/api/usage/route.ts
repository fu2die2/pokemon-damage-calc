import { moveUsageFromRows, type UsageRow } from "@/lib/move-usage";
import { showdownId } from "@/lib/showdown-id";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("slug")?.trim() ?? "";
  const id = slug ? showdownId(slug) : "";
  if (!id) return NextResponse.json({ slug, showdownId: "", moves: {} });

  const upstream = await fetch(`https://championsbattledata.com/api/battle/Doubles/${encodeURIComponent(id)}`, {
    next: { revalidate: 60 * 60 * 6 },
  });
  if (!upstream.ok) return NextResponse.json({ slug, showdownId: id, moves: {} });

  const body = (await upstream.json()) as { rows?: UsageRow[] };
  return NextResponse.json({
    slug,
    showdownId: id,
    format: "Doubles",
    moves: moveUsageFromRows(body.rows ?? []),
  });
}

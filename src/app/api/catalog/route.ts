import { loadCatalog } from "@/lib/catalog/load";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const catalog = await loadCatalog();
  return NextResponse.json(catalog, {
    headers: {
      "Cache-Control": "public, max-age=300, stale-while-revalidate=3600",
    },
  });
}

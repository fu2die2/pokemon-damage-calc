import { NextResponse } from "next/server";
import { officialArtworkUrl, pokemonComArtworkUrl } from "@/lib/pokemon/sprite";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  const alt = searchParams.get("alt") === "1";
  if (!Number.isFinite(id) || id <= 0) {
    return new NextResponse("bad id", { status: 400 });
  }

  const url = alt ? pokemonComArtworkUrl(id) : officialArtworkUrl(id);
  const upstream = await fetch(url, { cache: "force-cache" });
  if (!upstream.ok || !upstream.body) {
    if (!alt) {
      const fallback = await fetch(pokemonComArtworkUrl(id), { cache: "force-cache" });
      if (fallback.ok && fallback.body) {
        return new NextResponse(fallback.body, {
          headers: {
            "content-type": fallback.headers.get("content-type") ?? "image/png",
            "cache-control": "public, max-age=86400, immutable",
          },
        });
      }
    }
    return new NextResponse("not found", { status: 404 });
  }

  return new NextResponse(upstream.body, {
    headers: {
      "content-type": upstream.headers.get("content-type") ?? "image/png",
      "cache-control": "public, max-age=86400, immutable",
    },
  });
}

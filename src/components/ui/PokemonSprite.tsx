"use client";

import { useState } from "react";
import { localSpriteSrc } from "@/lib/pokemon/sprite";

type Props = {
  src?: string | null;
  fallbackSrc?: string | null;
  dexNo?: number | null;
  name: string;
  size?: number;
};

export function PokemonSprite({ src, fallbackSrc, dexNo, name, size = 48 }: Props) {
  const [stage, setStage] = useState(0);
  const candidates = [localSpriteSrc(dexNo), src, dexNo ? `/api/sprite?id=${dexNo}&alt=1` : undefined, fallbackSrc].filter(
    (v): v is string => Boolean(v),
  );
  const unique = candidates.filter((v, i) => candidates.indexOf(v) === i);
  const url = unique[stage];

  if (!url) {
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] text-slate-400"
        style={{ width: size, height: size }}
      >
        ?
      </span>
    );
  }

  return (
    // 同一オリジンのプロキシ経由で公式アセットを表示する。
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={name}
      width={size}
      height={size}
      className="inline-block shrink-0 object-contain"
      referrerPolicy="no-referrer"
      onError={() => setStage((s) => s + 1)}
    />
  );
}

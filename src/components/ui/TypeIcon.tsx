import { typeIconSrc } from "@/lib/pokemon/type-icon";

export function TypeIcon({ type, className = "" }: { type?: string; className?: string }) {
  const src = typeIconSrc(type);
  if (!src || !type) return null;
  return (
    // 公式タイプ画像は固定サイズのPNG。
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={type} title={type} className={`inline-block h-4 w-auto shrink-0 align-middle ${className}`} />
  );
}

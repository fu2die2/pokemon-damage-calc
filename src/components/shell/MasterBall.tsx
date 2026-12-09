export function MasterBall({ className = "size-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M3 32a29 29 0 0 1 58 0" fill="#9a45c8" />
      <path d="M3 32a29 29 0 0 0 58 0" fill="#f4f1f8" />
      <rect x="2" y="28" width="60" height="8" fill="#1b1224" />
      <circle cx="32" cy="32" r="29" fill="none" stroke="#1b1224" strokeWidth="2.5" />
      <circle cx="32" cy="32" r="10" fill="#f7f5fb" stroke="#1b1224" strokeWidth="2.5" />
      <path
        d="M26.2 37.2 29.2 27.4 32 33.2 34.8 27.4 37.8 37.2"
        fill="none"
        stroke="#e24b9a"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

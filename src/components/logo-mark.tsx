export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden
      className="shrink-0"
    >
      <circle cx="16" cy="16" r="16" fill="rgb(var(--c-signal))" />
      <circle cx="16" cy="16" r="7.5" stroke="white" strokeWidth="1.8" />
      <path d="M16 5.5v21M5.5 16h21" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

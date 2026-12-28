/** A wall-mounted heating, drawn to match the Lucide icons around it. */
export function HeatingIcon({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="5" y="2" width="14" height="17" rx="3" />
      <path d="M9 14h2M15 14h.01M9 19v3M15 19v3" />
    </svg>
  );
}

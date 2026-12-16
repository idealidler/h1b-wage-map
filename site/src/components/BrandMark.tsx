/** Cohesive ascending 4-tier H-1B Wage Level brand mark matching the site favicon. */
export default function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="64" height="64" rx="15" fill="var(--foreground)" />
      <rect x="10.5" y="37" width="8.5" height="16" rx="3" fill="#ef4444" />
      <rect x="22" y="29" width="8.5" height="24" rx="3" fill="#f59e0b" />
      <rect x="33.5" y="21" width="8.5" height="32" rx="3" fill="#3b82f6" />
      <rect x="45" y="11" width="8.5" height="42" rx="3" fill="#10b981" />
      <circle cx="49.25" cy="15.3" r="1.9" fill="#d1fae5" />
    </svg>
  );
}

/** Cohesive ascending 4-tier H-1B Wage Level brand mark matching the site favicon and semantic palette. */
export default function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="64" height="64" rx="14" fill="var(--foreground)" />
      <rect x="10.5" y="37" width="8.5" height="16" rx="2.5" fill="#c94646" />
      <rect x="22" y="29" width="8.5" height="24" rx="2.5" fill="#d18417" />
      <rect x="33.5" y="21" width="8.5" height="32" rx="2.5" fill="#3b72d6" />
      <rect x="45" y="11" width="8.5" height="42" rx="2.5" fill="#0f9171" />
      <circle cx="49.25" cy="15.3" r="1.9" fill="#d1fae5" />
    </svg>
  );
}

import Link from "next/link";
import { ChevronRight } from "lucide-react";

export interface BreadcrumbTrailItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbTrailItem[];
  className?: string;
}

/**
 * Accessible visible breadcrumb navigation matching BreadcrumbList JSON-LD markup.
 * The final item represents the current page (`aria-current="page"`).
 */
export default function Breadcrumbs({ items, className = "" }: BreadcrumbsProps) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[var(--foreground-muted)]">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0">
              {idx > 0 && (
                <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
              )}
              {isLast || !item.href ? (
                <span
                  aria-current={isLast ? "page" : undefined}
                  className="font-semibold text-[var(--foreground)] truncate max-w-[240px] sm:max-w-none"
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  prefetch={false}
                  className="hover:text-[var(--brand-primary)] hover:underline underline-offset-2 transition-colors whitespace-nowrap"
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

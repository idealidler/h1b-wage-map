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
      <ol className="type-caption flex flex-wrap items-center gap-1.5 text-text-muted">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0">
              {idx > 0 && (
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-text-muted opacity-70" aria-hidden="true" />
              )}
              {isLast || !item.href ? (
                <span
                  aria-current={isLast ? "page" : undefined}
                  className="font-semibold text-text-primary truncate max-w-[240px] sm:max-w-none"
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  prefetch={false}
                  className="rounded-[var(--radius-xs)] hover:text-brand-primary hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus transition-colors whitespace-nowrap"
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

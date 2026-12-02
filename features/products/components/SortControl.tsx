import Link from "next/link";

import { cn } from "@/lib/utils";
import type { SearchSort } from "@/features/products/search";

import { SORT_OPTIONS, buildSortHref } from "./sort-href";

interface SortControlProps {
  currentCategory?: string;
  currentQuery?: string;
  currentSort?: SearchSort;
  /** Grid is the URL-less default; only `list` is carried into sort links. */
  currentView?: "grid" | "list";
}

/**
 * Server-driven sort: a group of plain links, so sorting is a navigation and
 * needs no client JS. Each link keeps category and q, resets paging, and never
 * carries a cursor. A list view is carried through so sorting keeps the mode.
 * The selected option is marked with `aria-current`.
 */
export function SortControl({
  currentCategory,
  currentQuery,
  currentSort = "relevance",
  currentView,
}: SortControlProps) {
  const hrefFor = (sort: SearchSort) => {
    const href = buildSortHref({ category: currentCategory, q: currentQuery }, sort);
    return currentView === "list" ? href.replace(/skip=0$/, "view=list&skip=0") : href;
  };

  return (
    <nav
      aria-label="Sort products"
      className="catalogue-sort min-w-0 max-w-full"
    >
      <ul className="flex flex-wrap gap-2">
        {SORT_OPTIONS.map(({ value, label }) => {
          const isActive = value === currentSort;
          return (
            <li key={value}>
              <Link
                href={hrefFor(value)}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "press inline-flex min-h-11 items-center justify-center rounded-full border px-4 text-[0.625rem] font-semibold tracking-[0.08em] whitespace-nowrap uppercase transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none",
                  isActive
                    ? "border-action bg-action text-action-foreground"
                    : "border-line bg-panel text-ink-2 hover:border-line-strong hover:text-foreground",
                )}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

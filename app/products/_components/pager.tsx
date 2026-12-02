import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import type { SearchSort } from "@/features/products/search";
import { cn } from "@/lib/utils";

interface PagerProps {
  total: number;
  skip: number;
  limit: number;
  /** Objects on the current page; progress counts up to this. Defaults to `limit`. */
  shown?: number;
  /** Keyset cursor for Next only. The caller decides when a cursor is allowed. */
  nextCursor?: string;
  baseParams: {
    category?: string;
    q?: string;
    sort?: SearchSort;
    view?: "list";
  };
}

const controlBase =
  "press inline-flex min-h-12 items-center gap-1.5 rounded-full border px-5 text-[0.6875rem] font-semibold tracking-[0.12em] uppercase";
const controlEnabled =
  "border-line-strong text-gray-secondary transition-colors hover:bg-panel-2 hover:text-gray-primary";
const controlDisabled =
  "cursor-not-allowed border-line/60 text-gray-quaternary/70";

/**
 * Previous/Next pager. Previous and Next keep category, q, sort, and list view,
 * and always write the skip offset. Only Next can carry the caller's cursor.
 */
export function Pager({ total, skip, limit, shown, nextCursor, baseParams }: PagerProps) {
  // A non-finite or non-positive limit would divide by zero; treat it as 1.
  const pageSize = Number.isFinite(limit) && limit > 0 ? limit : 1;
  const page = Math.floor(skip / pageSize) + 1;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const hasPrevious = skip > 0;
  const hasNext = skip + pageSize < total;
  const loaded = shown ?? pageSize;
  const progress = total > 0 ? Math.min(100, ((skip + loaded) * 100) / total) : 0;

  const hrefFor = (nextSkip: number, cursor?: string) => {
    const query = new URLSearchParams();
    if (baseParams.category) query.set("category", baseParams.category);
    if (baseParams.q) query.set("q", baseParams.q);
    if (baseParams.sort && baseParams.sort !== "relevance") query.set("sort", baseParams.sort);
    if (baseParams.view === "list") query.set("view", "list");
    query.set("skip", String(Math.max(0, nextSkip)));
    if (cursor) query.set("cursor", cursor);
    return `/products?${query.toString()}`;
  };

  return (
    <nav
      aria-label="Pagination"
      className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line-strong py-5 md:mt-16"
    >
      <p className="font-display text-2xl leading-none font-semibold tracking-[-0.02em] text-gray-primary tabular-nums">
        Page {page} of {pages}
      </p>

      {total > 0 && (
        <div
          data-pager-progress
          aria-hidden="true"
          className="relative h-0.5 max-w-64 flex-1 overflow-hidden bg-line"
        >
          <span
            className="absolute inset-y-0 start-0 bg-foreground"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      <div className="flex items-center gap-2">
        {hasPrevious ? (
          <Link
            href={hrefFor(skip - pageSize)}
            className={cn(controlBase, controlEnabled)}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            Previous
          </Link>
        ) : (
          <span aria-disabled="true" className={cn(controlBase, controlDisabled)}>
            <ChevronLeft className="size-4" aria-hidden="true" />
            Previous
          </span>
        )}

        {hasNext ? (
          <Link
            href={hrefFor(skip + pageSize, nextCursor)}
            className={cn(controlBase, controlEnabled)}
          >
            Next
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        ) : (
          <span aria-disabled="true" className={cn(controlBase, controlDisabled)}>
            Next
            <ChevronRight className="size-4" aria-hidden="true" />
          </span>
        )}
      </div>
    </nav>
  );
}

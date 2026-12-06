import React from "react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Products loading state. It mirrors the atelier page zones one-for-one so
 * the skeleton paints the same chrome the listing hydrates into —
 * announcement, sticky header, compact masthead, ticker, sticky filter bar,
 * catalogue gallery (featured rail + asymmetric grid + field note + pager).
 * Same tokens, same breakpoints, same grid spans as `page.tsx`: never the
 * generic shop sidebar layout.
 */

function Tile({ className = "" }: { className?: string }) {
  return (
    <li className={`min-w-0 ${className}`}>
      <div className="flex h-full flex-col gap-3">
        <Skeleton className="aspect-[4/3] w-full rounded-xl" />
        <Skeleton className="h-2.5 w-1/3 rounded-full" />
        <Skeleton className="h-5 w-3/4 rounded-full" />
        <div className="mt-auto flex items-center justify-between gap-3">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="size-11 shrink-0 rounded-full" />
        </div>
      </div>
    </li>
  );
}

export default function ProductsLoading() {
  return (
    <div role="status" aria-label="Loading products">
      <span className="sr-only">Loading products…</span>

      {/* Announcement band. */}
      <div aria-hidden="true" className="border-b border-line bg-panel">
        <div className="shell flex min-h-9 items-center justify-between gap-4">
          <Skeleton className="h-2.5 w-40 rounded-full" />
          <Skeleton className="hidden h-2.5 w-28 rounded-full min-[681px]:block" />
        </div>
      </div>

      {/* Sticky atelier header. */}
      <div
        aria-hidden="true"
        className="sticky top-0 z-40 h-[var(--atelier-head-h)] border-b border-line bg-background/80"
      >
        <div className="shell flex h-full flex-nowrap items-center gap-2 sm:gap-4">
          <Skeleton className="h-7 w-24 shrink-0 rounded-lg" />
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <div className="hidden w-full max-w-md min-w-0 flex-1 md:block">
              <Skeleton className="h-10 w-full max-w-md rounded-full" />
            </div>
            <Skeleton className="size-11 shrink-0 rounded-full" />
            <Skeleton className="size-11 shrink-0 rounded-full" />
            <Skeleton className="size-11 shrink-0 rounded-full" />
          </div>
        </div>
      </div>

      <div aria-hidden="true">
        {/* Compact masthead. */}
        <div className="hero-compact text-foreground">
          <div className="shell pt-8 pb-12 md:pt-14 md:pb-20">
            <div className="flex flex-col gap-1 border-b border-line pb-3 sm:flex-row sm:items-baseline sm:justify-between">
              <Skeleton className="h-2.5 w-32 rounded-full" />
              <Skeleton className="h-2.5 w-40 rounded-full" />
            </div>
            <div className="mt-6 grid items-end gap-6 md:grid-cols-12">
              <div className="flex flex-col gap-3 md:col-span-12 lg:col-span-9">
                <Skeleton className="h-16 w-3/4 rounded-xl md:h-28" />
                <Skeleton className="ml-[clamp(0.5rem,4vw,3rem)] h-16 w-2/3 rounded-xl md:h-28" />
              </div>
              <div className="flex max-w-[36ch] flex-col gap-3 md:col-span-5 md:col-start-8 lg:col-span-3 lg:col-start-10">
                <Skeleton className="h-4 w-full rounded-full" />
                <Skeleton className="h-4 w-5/6 rounded-full" />
                <Skeleton className="h-11 w-32 rounded-full" />
              </div>
            </div>
            <div className="mt-8 flex flex-wrap items-baseline gap-x-8 gap-y-3 border-t border-line pt-4">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          </div>
        </div>

        {/* Ticker band. */}
        <div className="border-y border-line py-[13px]">
          <div className="shell flex items-center gap-9 overflow-hidden">
            <Skeleton className="h-5 w-24 shrink-0 rounded-full" />
            <Skeleton className="h-5 w-32 shrink-0 rounded-full" />
            <Skeleton className="h-5 w-28 shrink-0 rounded-full" />
          </div>
        </div>

        {/* Sticky filter bar. */}
        <div className="sticky top-atelier-head z-30 border-b border-line bg-background/90">
          <div className="shell flex flex-wrap items-center gap-x-4 gap-y-2 py-2 min-[1181px]:flex-nowrap">
            <Skeleton className="order-2 min-h-12 w-32 rounded-full min-[1181px]:order-1" />
            <div className="order-1 flex w-full flex-wrap items-center gap-2 min-[1181px]:order-2 min-[1181px]:w-auto min-[1181px]:flex-nowrap">
              <Skeleton className="h-3 w-24 rounded-full" />
              <Skeleton className="min-h-11 w-24 rounded-full" />
              <Skeleton className="hidden min-h-11 w-24 rounded-full sm:block" />
              <Skeleton className="hidden min-h-11 w-24 rounded-full md:block" />
              <Skeleton className="h-11 w-32 rounded-full" />
            </div>
          </div>
        </div>

        {/* Catalogue gallery. */}
        <div className="shell mt-8 pb-20 md:mt-10 md:pb-28">
          <Skeleton className="h-2.5 w-36 rounded-full" />
          <Skeleton className="mt-2 h-10 w-2/3 rounded-xl" />

          <div className="mt-10 border-y border-line py-8 md:py-10">
            <div className="flex items-end justify-between gap-3">
              <Skeleton className="h-6 w-48 rounded-lg" />
              <Skeleton className="hidden h-3 w-40 rounded-full sm:block" />
            </div>
            <div className="no-scrollbar mt-6 flex gap-4 overflow-hidden pb-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="w-[17rem] shrink-0">
                  <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                  <Skeleton className="mt-3 h-4 w-2/3 rounded-full" />
                </div>
              ))}
            </div>
          </div>

          <ul
            aria-label="Loading products"
            className="mt-8 grid grid-cols-12 items-stretch gap-[clamp(0.75rem,1.35vw,1.125rem)] md:mt-10"
          >
            <Tile className="col-span-12 min-[681px]:col-span-12 min-[981px]:col-span-7" />
            <Tile className="col-span-12 min-[681px]:col-span-6 min-[981px]:col-span-5" />
            <Tile className="col-span-12 min-[681px]:col-span-6 min-[981px]:col-span-4" />
            <Tile className="col-span-12 min-[681px]:col-span-6 min-[981px]:col-span-4" />
            <Tile className="col-span-12 min-[681px]:col-span-6 min-[981px]:col-span-4" />
            <Tile className="col-span-12 min-[681px]:col-span-6 min-[981px]:col-span-4" />
            <li className="col-span-12 min-w-0 min-[681px]:col-span-6 min-[981px]:col-span-8">
              <Skeleton className="h-full min-h-64 w-full rounded-[1.25rem]" />
            </li>
            <Tile className="col-span-12 min-[681px]:col-span-6 min-[981px]:col-span-4" />
          </ul>

          {/* Pager row. */}
          <div className="mt-12 flex items-center justify-between gap-4 border-t border-line-strong py-5 md:mt-16">
            <Skeleton className="h-6 w-24 rounded-full" />
            <div className="flex items-center gap-2">
              <Skeleton className="min-h-12 w-28 rounded-full" />
              <Skeleton className="min-h-12 w-24 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

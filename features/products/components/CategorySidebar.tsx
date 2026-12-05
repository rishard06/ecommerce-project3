"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@/components/ui/navigation-menu";

interface Category {
  slug: string;
  name: string;
}

interface CategorySidebarProps {
  categories: Category[];
  currentCategory?: string;
  /** Active listing view. Every chip keeps `view=list` when it is set. */
  currentView?: "list";
}

/** Grid is the URL-less default; only list mode appends the view param. */
function chipHref(path: string, currentView?: "list") {
  return currentView === "list" ? `${path}&view=list` : path;
}

/**
 * V1 filter rail on shadcn NavigationMenu primitives: the list is a 48px-chip
 * horizontal, snapping track. NavigationMenu renders the `nav`/`ul`/`li`
 * landmarks (arrow-key travel comes free); the chips keep the old
 * `/products?category=…&skip=0` hrefs, so filtering stays a server
 * navigation. `min-w-24` gives short labels the mockup's 96px chip; longer
 * catalog names grow instead of truncating. The rail stays one row at every
 * breakpoint — with 24 catalog categories, wrapping turned the filter into a
 * three-row wall — and the trailing fade exposes the next chip (Law of
 * Closure). The active chip is the page's one lime fill in this region.
 */
export function CategorySidebar({
  categories,
  currentCategory,
  currentView,
}: CategorySidebarProps) {
  const scrollContainerRef = React.useRef<HTMLUListElement>(null);
  const activeLinkRef = React.useRef<HTMLAnchorElement>(null);

  React.useEffect(() => {
    if (!activeLinkRef.current || !scrollContainerRef.current) return;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // `inline: "center"` keeps the active chip visible on the horizontal rail
    // without scrolling the page vertically (jsdom has no scrollIntoView).
    activeLinkRef.current.scrollIntoView?.({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [currentCategory]);

  const linkClass = (isActive: boolean) =>
    cn(
      "catalogue-chip press inline-flex min-h-12 items-center justify-center rounded-full border px-4 text-[0.625rem] font-semibold tracking-[0.08em] whitespace-nowrap uppercase transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none",
      isActive
        ? "border-action bg-action text-action-foreground"
        : "border-line bg-transparent text-ink-2 hover:border-line-strong hover:text-foreground",
    );

  return (
    <NavigationMenu
      aria-label="Filter products by category"
      className="mt-6 mb-1 max-w-none flex-none justify-start"
    >
      <NavigationMenuList
        ref={scrollContainerRef}
        className="rail-fade no-scrollbar w-full snap-x snap-proximity justify-start gap-2 space-x-0 overflow-x-auto pt-2 pb-2.5"
      >
        <NavigationMenuItem className="shrink-0 snap-start">
          <NavigationMenuLink asChild>
            <Link
              href={chipHref("/products?skip=0", currentView)}
              aria-current={!currentCategory ? "page" : undefined}
              className={linkClass(!currentCategory)}
            >
              All
            </Link>
          </NavigationMenuLink>
        </NavigationMenuItem>

        {categories.map((category) => {
          const isActive = currentCategory === category.slug;
          return (
            <NavigationMenuItem
              key={category.slug}
              className="shrink-0 snap-start"
            >
              <NavigationMenuLink asChild>
                <Link
                  ref={isActive ? activeLinkRef : null}
                  href={chipHref(
                    `/products?category=${category.slug}&skip=0`,
                    currentView,
                  )}
                  aria-current={isActive ? "page" : undefined}
                  className={linkClass(isActive)}
                >
                  <span className="capitalize">{category.name}</span>
                </Link>
              </NavigationMenuLink>
            </NavigationMenuItem>
          );
        })}
      </NavigationMenuList>
    </NavigationMenu>
  );
}

"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Category {
  slug: string;
  name: string;
}

interface CategoryDropdownProps {
  categories: Category[];
  currentCategory?: string;
  /** Active listing view. Every item keeps `view=list` when it is set. */
  currentView?: "list";
}

/** Grid is the URL-less default; only list mode appends the view param. */
function chipHref(path: string, currentView?: "list") {
  return currentView === "list" ? `${path}&view=list` : path;
}

/**
 * Catalogue picker on the installed shadcn DropdownMenu. The trigger names the
 * current category (or "Catalogue" on the unfiltered view) and opens one
 * scrollable menu, so 24 catalog categories no longer turn the sticky bar into
 * a scrolling chip wall. Items stay real `/products?category=…&skip=0` links,
 * so filtering is still a server navigation; the active item is the single
 * lime fill in the region and keeps `aria-current="page"`.
 */
export function CategoryDropdown({
  categories,
  currentCategory,
  currentView,
}: CategoryDropdownProps) {
  const activeCategory = categories.find(
    (category) => category.slug === currentCategory,
  );

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="press inline-flex min-h-11 min-w-11 max-w-full cursor-pointer items-center gap-2 rounded-full border border-line bg-panel px-3 text-[0.625rem] font-semibold tracking-[0.08em] whitespace-nowrap text-ink-2 uppercase transition-colors duration-200 hover:border-line-strong hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none aria-expanded:border-line-strong aria-expanded:text-foreground min-[681px]:px-4"
        >
          <span className="min-w-0 truncate">
            {activeCategory?.name ||
              currentCategory?.replace(/-/g, " ") ||
              "Catalogue"}
          </span>
          <ChevronDown
            className="size-4 shrink-0"
            data-icon="inline-end"
            aria-hidden="true"
          />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        sideOffset={6}
        className="w-auto min-w-56 max-w-[min(20rem,calc(100vw-2rem))] p-2"
      >
        <DropdownMenuLabel className="px-2 text-[0.625rem] font-semibold tracking-[0.14em] text-gray-tertiary uppercase">
          Categories
        </DropdownMenuLabel>
        <DropdownMenuGroup>
          <DropdownMenuItem
            asChild
            className={cn(
              "min-h-11 cursor-pointer px-2 text-[0.6875rem] font-semibold tracking-[0.06em] uppercase",
              currentCategory
                ? "text-ink-2 focus:text-foreground"
                : "bg-action text-action-foreground focus:bg-action focus:text-action-foreground",
            )}
          >
            <Link
              href={chipHref("/products?skip=0", currentView)}
              aria-current={currentCategory ? undefined : "page"}
            >
              All
            </Link>
          </DropdownMenuItem>

          {categories.map((category) => {
            const isActive = currentCategory === category.slug;
            return (
              <DropdownMenuItem
                key={category.slug}
                asChild
                className={cn(
                  "min-h-11 cursor-pointer px-2 text-[0.6875rem] font-semibold tracking-[0.06em] uppercase",
                  isActive
                    ? "bg-action text-action-foreground focus:bg-action focus:text-action-foreground"
                    : "text-ink-2 focus:text-foreground",
                )}
              >
                <Link
                  href={chipHref(
                    `/products?category=${category.slug}&skip=0`,
                    currentView,
                  )}
                  aria-current={isActive ? "page" : undefined}
                >
                  <span className="min-w-0 truncate capitalize">
                    {category.name}
                  </span>
                </Link>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

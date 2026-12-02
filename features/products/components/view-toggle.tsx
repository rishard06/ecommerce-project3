import Link from "next/link";
import { LayoutGrid, List } from "lucide-react";

import { cn } from "@/lib/utils";
import type { SearchSort } from "@/features/products/search";

import { buildSortHref } from "./sort-href";

interface ViewToggleProps {
  view: "grid" | "list";
  baseParams: {
    category?: string;
    q?: string;
    sort?: SearchSort;
  };
}

/**
 * Grid/list switch as plain links. Grid is the URL-less default and list writes
 * `view=list`; both keep category, q, and sort, and reset paging. An unknown
 * view value renders as grid.
 */
export function ViewToggle({ view, baseParams }: ViewToggleProps) {
  const active = view === "list" ? "list" : "grid";
  const sort = baseParams.sort ?? "relevance";
  const current = { category: baseParams.category, q: baseParams.q };
  const gridHref = buildSortHref(current, sort);
  const listHref = gridHref.replace(/skip=0$/, "view=list&skip=0");

  const options = [
    { value: "grid", label: "Grid", href: gridHref, Icon: LayoutGrid },
    { value: "list", label: "List", href: listHref, Icon: List },
  ] as const;

  return (
    <nav
      aria-label="Product layout"
      className="inline-flex overflow-hidden rounded-full border border-line"
    >
      {options.map(({ value, label, href, Icon }) => {
        const isActive = value === active;
        return (
          <Link
            key={value}
            href={href}
            aria-pressed={isActive ? "true" : "false"}
            className={cn(
              "press inline-flex min-h-11 items-center gap-2 px-4 text-[0.625rem] font-semibold tracking-[0.08em] whitespace-nowrap uppercase transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none",
              value === "list" && "border-line border-l",
              isActive
                ? "bg-panel-2 text-foreground"
                : "text-ink-2 hover:text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

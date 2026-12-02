import React from "react";
import Link from "next/link";
import { SearchIcon } from "lucide-react";

import Search from "@/components/layout/Search";
import UserAction from "@/components/layout/UserAction";

import { BagLink, FavoritesLink } from "./header-counts";

type AtelierView = "list";

interface AtelierHeaderProps {
  /**
   * Active listing view. Every listing link preserves `view=list` when it is
   * set (uniform view rule); only the view toggle writes or removes it.
   */
  currentView?: AtelierView;
}

/** Append `view=list` to a listing href without disturbing its own params. */
function listingHref(href: string, view?: AtelierView) {
  if (view !== "list") return href;
  const [path, query] = href.split("?");
  return query ? `${path}?view=list&${query}` : `${path}?view=list`;
}

/**
 * Atelier header. Fixed height and no-wrap at every width (R1). Below md the
 * row itself scrolls horizontally: the logo and nav never wrap or collapse,
 * and the tool cluster stays mounted to the right, reachable by swipe. From md
 * up the row is static and the nav flexes as before. The sticky filter bar's
 * `--atelier-head-h` offset stays exact. Shop keeps `aria-current="page"`
 * because it marks the section, not the active sort or view.
 */
export function AtelierHeader({ currentView }: AtelierHeaderProps) {
  return (
    <header className="sticky top-0 z-40 h-[var(--atelier-head-h)] border-b border-line bg-background/80 backdrop-blur-xl print:hidden">
      <div className="shell flex h-full flex-nowrap items-center gap-2 sm:gap-4 max-md:no-scrollbar max-md:overflow-x-auto">
        <Link
          href="/"
          aria-label="tended. home"
          className="inline-flex shrink-0 items-center font-display text-2xl leading-none font-semibold tracking-[-0.045em] text-foreground"
        >
          tended<span className="text-accent-text">.</span>
        </Link>

        <nav
          aria-label="Primary"
          className="no-scrollbar min-w-0 flex-1 overflow-x-auto max-md:flex-none"
        >
          <ul className="flex flex-nowrap items-center gap-1">
            <li>
              <Link
                href={listingHref("/products", currentView)}
                aria-current="page"
                className="inline-flex min-h-11 items-center rounded-full px-3 text-[11px] font-medium tracking-[0.16em] text-foreground uppercase shadow-[inset_0_-1px_0_var(--line-strong)] transition-colors hover:text-foreground"
              >
                Shop
              </Link>
            </li>
            <li>
              <Link
                href={listingHref("/products?sort=newest&skip=0", currentView)}
                className="inline-flex min-h-11 items-center rounded-full px-3 text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase transition-colors hover:text-foreground"
              >
                Newest
              </Link>
            </li>
          </ul>
        </nav>

        {/* Mirrors the shell NavBar: the input bar is desktop-only; phones
            reach search through the always-mounted /search link instead. */}
        <div className="hidden min-w-0 max-w-md flex-[1_1_9rem] md:block">
          <Search />
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Link
            href="/search"
            aria-label="Search the catalogue"
            className="inline-grid size-11 place-items-center rounded-full border border-transparent text-ink-2 transition-colors hover:border-line-strong hover:bg-panel hover:text-foreground"
          >
            <SearchIcon className="size-[17px]" aria-hidden="true" />
          </Link>
          <FavoritesLink />
          <BagLink />
          <UserAction />
        </div>
      </div>
    </header>
  );
}

export default AtelierHeader;

import React from "react";
import Link from "next/link";
import { SearchIcon } from "lucide-react";

import UserAction from "@/components/layout/UserAction";

import { BagLink, FavoritesLink } from "./header-counts";

/**
 * Atelier header, aligned with the shell navbar: the Geist wordmark on the
 * left and one outline ghost tool cluster on the right (search, favorites,
 * cart, account). Fixed height and no-wrap at every width (R1); below md the
 * row scrolls horizontally when the brand and four 44px tools outgrow it, so
 * nothing wraps and the page itself never scrolls sideways. The sticky filter
 * bar's `--atelier-head-h` offset stays exact.
 */
export function AtelierHeader() {
  return (
    <header className="sticky top-0 z-40 h-[var(--atelier-head-h)] border-b border-line bg-background/80 backdrop-blur-xl print:hidden">
      <div className="shell flex h-full flex-nowrap items-center gap-2 sm:gap-4 max-md:no-scrollbar max-md:overflow-x-auto">
        <Link
          href="/"
          aria-label="tended. home"
          className="inline-flex shrink-0 items-center text-2xl leading-none font-semibold tracking-tight text-foreground transition-opacity hover:opacity-80 md:text-[1.7rem]"
        >
          tended<span className="text-accent-text">.</span>
        </Link>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <Link
            href="/search"
            aria-label="Search the catalogue"
            className="inline-grid size-11 shrink-0 place-items-center rounded-full border border-line text-gray-secondary transition-colors hover:bg-panel-2"
          >
            <SearchIcon className="size-5" aria-hidden="true" />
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

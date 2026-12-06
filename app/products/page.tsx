import React from "react";
import Link from "next/link";
import ProductCard from "@/features/products/components/ProductCard";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { getCategories, getFeatureProducts, getProducts } from "@/lib/products";
import {
  decodeCursor,
  encodeCursor,
  isCursorPaginationEnabled,
  isSearchSort,
  supportsCursorPaging,
} from "@/features/products/search";
import { CategoryDropdown } from "@/features/products/components/CategoryDropdown";
import FeaturedProductsRow from "@/features/products/components/FeaturedProductsRow";
import { SortControl } from "@/features/products/components/SortControl";
import { ViewToggle } from "@/features/products/components/view-toggle";
import {
  FIELD_NOTE_SORTED_SPAN,
  getGallerySpan,
} from "@/features/products/components/gallery-layout";
import {
  FEATURED_ROW_LIMIT,
  shouldShowFeaturedRow,
} from "@/features/products/components/featured-row";
import Ticker from "@/components/marketing/Ticker";
import MeshBlobs from "@/components/marketing/MeshBlobs";
import { cn } from "@/lib/utils";
import { AtelierAnnouncement } from "./_components/announcement";
import { AtelierHeader } from "./_components/header";
import { CraftBand } from "./_components/craft-band";
import { AtelierFooter } from "./_components/footer";
import { Pager } from "./_components/pager";
import { EmptyState } from "./_components/empty-state";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

/** V1 editorial ticker copy. The band owns the motion. */
const TICKER_ITEMS = ["Small batch", "Repairable", "Carbon-neutral"] as const;

/** Two-digit catalogue numbering (06, not 6). */
const pad = (value: number) => String(value).padStart(2, "0");

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    skip?: string;
    q?: string;
    sort?: string;
    cursor?: string;
    view?: string;
  }>;
}) {
  const params = await searchParams;
  const currentCategory = params.category;
  const q = params.q?.trim() || undefined;
  const requestedSort = isSearchSort(params.sort) ? params.sort : undefined;
  // Relevance is the default browse URL, so an explicit `?sort=relevance`
  // (hand-typed or bookmarked) is browse, not a sorted view.
  const sort = requestedSort === "relevance" ? undefined : requestedSort;
  // A non-default sort is the editorial "equal billing" view: every card is a
  // standard 4-col tile and the field note becomes a full-width band.
  const sortedView = sort !== undefined;
  // Grid is the URL-less default: only `?view=list` is ever written, and any
  // unknown/malformed value falls back to grid rather than erroring.
  const view: "grid" | "list" = params.view === "list" ? "list" : "grid";
  const listView = view === "list";
  // Sorted and list views both drop the editorial hierarchy and put the field
  // note in a full-width band at the end.
  const flatView = sortedView || listView;
  // Category or search filtering without a sort suppresses the field note.
  const filteredView = Boolean(currentCategory || q);
  const requestedSkip = Number.parseInt(params.skip ?? "0", 10);
  // A malformed skip must not produce NaN hrefs; paging falls back to page 1.
  const skip = Number.isFinite(requestedSkip) ? Math.max(0, requestedSkip) : 0;
  const limit = 20;

  // Guarded rollout: `skip` is the default paging mode. A cursor is only
  // trusted while the flag is on, only decodes to a slug, and only applies to
  // the slug-ordered sorts — anything else is ignored, so legacy links work.
  const cursorEnabled = isCursorPaginationEnabled();
  const cursor =
    cursorEnabled && supportsCursorPaging(sort) && decodeCursor(params.cursor)
      ? params.cursor
      : undefined;

  // The featured rail belongs to the plain browse view; any search, filter,
  // sort, or cursor leaves the page as pure results.
  const showFeatured = shouldShowFeaturedRow({
    category: currentCategory,
    q,
    sort,
    cursor,
  });

  try {
    const [categories, productData, featured] = await Promise.all([
      getCategories(),
      getProducts(currentCategory, skip, limit, { q, sort, cursor }),
      // Only the unfiltered view pays for the featured query.
      showFeatured
        ? getFeatureProducts(FEATURED_ROW_LIMIT)
        : Promise.resolve([]),
    ]);

    const { products, total } = productData;
    const lastProduct = products[products.length - 1];
    // Next is the only forward hop, so it is the only link that carries a
    // cursor. "Previous" keeps the offset link (a cursor is forward-only, and
    // the products behind it are already known).
    const nextCursor =
      cursorEnabled && supportsCursorPaging(sort) && lastProduct
        ? encodeCursor(lastProduct.slug)
        : undefined;

    const categoryName = currentCategory?.replace(/-/g, " ");

    // Field-note span (R4 + v2 breakpoints): a sorted or list view owns a
    // full-width band at the end; a six-plus browse closes its row after the
    // sixth card; a short page fills the leftover row (681 halves for n=2/4,
    // full rows otherwise; 981 always closes full width).
    const fieldNoteSpan = flatView
      ? FIELD_NOTE_SORTED_SPAN
      : products.length >= 6
        ? "min-[681px]:col-span-6 min-[981px]:col-span-8"
        : products.length === 2 || products.length === 4
          ? "min-[681px]:col-span-6 min-[981px]:col-span-12"
          : "min-[681px]:col-span-12 min-[981px]:col-span-12";

    // The cream specimen panel is decoupled from the featured rail. Precedence
    // (R4): an active sort wins and renders the band last; a category/search
    // filter without a sort hides it; the plain browse keeps it after the
    // sixth object (or last on a short page). A filtered list without a sort
    // is still hidden; an unfiltered list follows the sorted band rule.
    const showFieldNote =
      sortedView || (!filteredView && products.length > 0);
    const fieldNotes = showFieldNote ? (
      <li
        className={cn("reveal col-span-12 min-w-0", fieldNoteSpan)}
        style={{ "--i": 7 } as React.CSSProperties}
      >
        <aside
          aria-labelledby="products-field-notes-title"
          className="catalogue-note flex h-full flex-col justify-between gap-6 rounded-[1.25rem] border border-specimen bg-specimen p-6 text-action-foreground md:p-10"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[0.6875rem] font-medium tracking-[0.18em] text-action-foreground/70 uppercase">
                Field notes — the edit
              </p>
              <h3
                id="products-field-notes-title"
                className="mt-1.5 font-display text-[clamp(1.5rem,2.2vw,2rem)] leading-none font-semibold tracking-[-0.03em] text-action-foreground"
              >
                On keeping
              </h3>
            </div>
            <span
              aria-hidden="true"
              className="font-display text-5xl leading-[0.7] italic text-action-foreground/20"
            >
              “
            </span>
          </div>

          <blockquote className="max-w-[24ch] font-display text-[clamp(1.625rem,3.2vw,3rem)] leading-[1.03] font-semibold tracking-[-0.03em] text-balance">
            A scratch is a record. We finish for{" "}
            <em className="italic">repair</em>, not for permanence.
          </blockquote>

          <div className="flex flex-wrap items-end justify-between gap-4 border-t border-action-foreground/15 pt-4">
            <p className="max-w-[34ch] text-[0.8125rem] leading-relaxed text-action-foreground/70">
              Notes from the workshop on keeping things longer.
            </p>
            <Link
              href="/returns"
              className="press inline-flex min-h-11 items-center gap-2 border-b border-action-foreground/30 text-[0.6875rem] font-semibold tracking-[0.12em] text-action-foreground uppercase transition-[gap,border-color] duration-200 hover:gap-3 hover:border-action-foreground focus-visible:outline-action-foreground"
            >
              Read the returns promise
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </li>
    ) : null;

    return (
      <>
        <a
          href="#catalogue"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:inline-flex focus:min-h-11 focus:cursor-pointer focus:items-center focus:rounded-full focus:bg-action focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-action-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          Skip to products
        </a>

        <AtelierAnnouncement />
        <AtelierHeader />

        <main id="products-content" tabIndex={-1} className="scroll-mt-24">
          {/* Zone 1 — opaque compact hero masthead. Same wash + mesh as the
              landing header via the shared `<MeshBlobs />`. Lime budget:
              outlined line. */}
          <header className="hero-compact text-foreground">
            <MeshBlobs />
            <section
              aria-labelledby="products-masthead-title"
              className="shell relative z-10 pt-8 pb-12 md:pt-14 md:pb-20"
            >
              <div className="flex flex-col gap-1 border-b border-line pb-3 text-[0.6875rem] font-medium tracking-[0.18em] text-gray-tertiary uppercase sm:flex-row sm:items-baseline sm:justify-between">
                <p>Catalogue — The edit</p>
                <p>Free shipping on every order</p>
              </div>

              <div className="mt-6 grid items-end gap-6 md:grid-cols-12">
                <h1
                  id="products-masthead-title"
                  className="reveal font-display text-[clamp(2.75rem,9vw,7.5rem)] leading-[0.88] font-semibold tracking-[-0.04em] text-balance md:col-span-12 lg:col-span-9"
                  style={{ "--i": 0 } as React.CSSProperties}
                >
                  <span className="block uppercase">Objects of</span>
                  <span className="masthead-outline mt-1 ml-[clamp(0.5rem,4vw,3rem)] block italic tracking-[-0.035em]">
                    Desire
                  </span>
                </h1>

                <div
                  className="reveal flex max-w-[36ch] flex-col items-start gap-5 md:col-span-5 md:col-start-8 lg:col-span-3 lg:col-start-10"
                  style={{ "--i": 1 } as React.CSSProperties}
                >
                  <p className="text-[clamp(1rem,1.35vw,1.125rem)] leading-[1.55] text-ink-2">
                    A small, deliberate collection of everyday essentials —
                    chosen for the way they wear, and repaired so they stay.
                  </p>
                  <a
                    href="#catalogue"
                    className="group press inline-flex min-h-11 items-center gap-2 border-b border-line-strong text-[0.6875rem] font-semibold tracking-[0.13em] text-foreground uppercase transition-[gap,border-color] duration-200 hover:gap-3 hover:border-ink-2"
                  >
                    Enter the edit
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-baseline gap-x-8 gap-y-3 border-t border-line pt-4 text-[0.6875rem] tracking-[0.1em] text-gray-tertiary uppercase">
                <p>
                  <span className="mr-1.5 font-display text-xl tracking-normal text-foreground">
                    {pad(total)}
                  </span>
                  objects
                </p>
                <p>
                  <span className="mr-1.5 font-display text-xl tracking-normal text-foreground">
                    {pad(categories.length)}
                  </span>
                  categories
                </p>
                <p>
                  <span className="mr-1.5 font-display text-xl tracking-normal text-foreground">
                    Free
                  </span>
                  shipping
                </p>
                <p className="w-full text-[0.625rem] tracking-[0.12em] sm:ml-auto sm:w-auto">
                  Carbon-neutral delivery
                </p>
              </div>
            </section>
          </header>

          {/* Zone 2 — transparent ticker below the masthead, same treatment as
              the landing page. The marquee is decorative; claims exposed once. */}
          <Ticker items={TICKER_ITEMS} />
          <p className="sr-only">Small batch. Repairable. Carbon-neutral.</p>

          {/* Zone 3 — sticky filter bar: the catalogue picker, the live result
              count, server sort and the grid/list switch. The atelier header
              is fixed-height and sticky at top 0, so the bar pins to the
              shared `--atelier-head-h` spacing token (`top-atelier-head`),
              never the old NavBar's `--nav-h`. Above 1181px the controls share
              one 44px row; below it the sort strip owns a second row, so the
              bar height is exactly `--atelier-filter-h` at every breakpoint
              and `#catalogue` can clear it without a fudge factor. */}
          <div className="sticky top-atelier-head z-30 border-y border-line bg-background/90 backdrop-blur-md">
            <div className="shell grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-2 min-[1181px]:flex min-[1181px]:flex-nowrap">
              <div
                role="search"
                aria-label="Filter objects by category"
                className="col-start-1 row-start-1 min-w-0 min-[1181px]:shrink-0"
              >
                <CategoryDropdown
                  categories={categories}
                  currentCategory={currentCategory}
                  currentView={listView ? "list" : undefined}
                />
              </div>
              <p
                className="sr-only text-[0.625rem] tracking-[0.12em] text-gray-tertiary uppercase tabular-nums min-[1181px]:not-sr-only min-[1181px]:shrink-0"
                aria-live="polite"
              >
                <span className="whitespace-nowrap">
                  Showing {Math.min(skip + 1, total)}–
                  {Math.min(skip + products.length, total)} of {total}
                </span>
              </p>
              <div className="col-span-2 row-start-2 min-w-0 min-[1181px]:col-span-1 min-[1181px]:row-auto min-[1181px]:flex-1">
                <SortControl
                  currentCategory={currentCategory}
                  currentQuery={q}
                  currentSort={sort ?? "relevance"}
                  currentView={view}
                />
              </div>
              <div className="col-start-2 row-start-1 justify-self-end min-[1181px]:col-auto min-[1181px]:justify-self-auto">
                <ViewToggle
                  view={view}
                  baseParams={{
                    category: currentCategory,
                    q,
                    sort,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Zone 4 — edit header, asymmetric 12-column gallery. */}
          <section
            id="catalogue"
            aria-labelledby="products-edit-title"
            tabIndex={-1}
            className="shell mt-8 scroll-mt-[calc(var(--atelier-head-h)+var(--atelier-filter-h))] pb-20 md:mt-10 md:pb-28 min-[1181px]:scroll-mt-[calc(var(--atelier-head-h)+var(--atelier-filter-h-inline))]"
          >
            <div className="pt-8 md:pt-10">
              <p className="text-[0.6875rem] font-medium tracking-[0.18em] text-gray-tertiary uppercase">
                Objects — the edit
              </p>
              <h2
                id="products-edit-title"
                className="mt-2 font-display text-[clamp(2rem,4.6vw,3.75rem)] leading-none font-semibold tracking-[-0.03em] text-gray-primary"
              >
                {q ? (
                  <>
                    Results for <em className="italic">“{q}”</em>
                  </>
                ) : categoryName ? (
                  <>
                    The <em className="capitalize italic">{categoryName}</em> edit
                  </>
                ) : (
                  <>
                    The edit, <em className="italic">chosen slowly.</em>
                  </>
                )}
              </h2>
            </div>

            {showFeatured && <FeaturedProductsRow products={featured} />}

            {products.length > 0 ? (
              <ul
                role="list"
                className="mt-8 grid grid-cols-12 items-stretch gap-[clamp(0.75rem,1.35vw,1.125rem)] md:mt-10"
              >
                {products.map((product, position) => {
                  const emphasis = flatView
                    ? undefined
                    : position === 0
                      ? "hero"
                      : position === 1
                        ? "feature"
                        : undefined;
                  const span = getGallerySpan(
                    products.length,
                    position,
                    sortedView,
                    view,
                  );

                  return (
                    <React.Fragment key={product.slug}>
                      <li
                        className={cn("reveal col-span-12 min-w-0", span)}
                        // Cap the stagger: beyond the first screenful, a 1.7s
                        // delay only hides content the visitor is scrolling to.
                        style={
                          {
                            "--i": Math.min(position + 2, 8),
                          } as React.CSSProperties
                        }
                      >
                        <ProductCard
                          slug={product.slug}
                          variantId={product.defaultVariantId}
                          title={product.title}
                          priceCents={product.priceCents}
                          image={product.image}
                          description={product.description}
                          isPopular={product.isPopular}
                          categoryName={product.categoryName}
                          index={position + 1}
                          emphasis={emphasis}
                          layout={
                            listView
                              ? "list"
                              : !flatView && position === 0
                                ? "horizontal"
                                : undefined
                          }
                          imageSizes={
                            !flatView &&
                            position === 0 &&
                            products.length === 1
                              ? "(min-width: 1288px) 682px, (min-width: 1080px) 55vw, (min-width: 768px) 100vw, 100vw"
                              : undefined
                          }
                          preload={!showFeatured && position === 0}
                        />
                      </li>

                      {/* After the sixth object: the 8-col note closes the row. */}
                      {!flatView && !filteredView && position === 5 && fieldNotes}
                    </React.Fragment>
                  );
                })}

                {/* Short browse: the note fills the last row. */}
                {!flatView && !filteredView && products.length < 6 && fieldNotes}

                {/* A sort or the list index moves the note to a full-width band. */}
                {flatView && fieldNotes}
              </ul>
            ) : (
              <EmptyState
                kind={q ? "search" : "category"}
                query={q}
                currentView={listView ? "list" : undefined}
              />
            )}

            <Pager
              total={total}
              skip={skip}
              limit={limit}
              shown={products.length}
              nextCursor={nextCursor}
              baseParams={{
                category: currentCategory,
                q,
                sort,
                view: listView ? "list" : undefined,
              }}
            />
          </section>

          <CraftBand />
        </main>

        <AtelierFooter />
      </>
    );
  } catch (error) {
    console.error("Error loading products:", error);
    return (
      <>
        <AtelierAnnouncement />
        <AtelierHeader />

        <main
          id="products-content"
          tabIndex={-1}
          className="shell flex min-h-[60vh] flex-col items-center justify-center py-20 text-center"
        >
          <div className="flex min-h-[26rem] w-full max-w-[46rem] flex-col items-center justify-center gap-3 rounded-[1.25rem] border border-dashed border-line-strong bg-panel px-6 py-16">
            <p className="text-[0.6875rem] font-medium tracking-[0.18em] text-gray-tertiary uppercase">
              The catalogue
            </p>
            <h1 className="font-display text-[clamp(2rem,4.6vw,3.75rem)] leading-none font-semibold tracking-[-0.03em] text-gray-primary">
              Something went wrong
            </h1>
            <p className="mt-1 max-w-[46ch] text-ink-2">
              We couldn&apos;t load the products right now.
            </p>
            <Link
              href="/products"
              className="press mt-3 inline-flex min-h-12 items-center rounded-full bg-action px-5 text-[0.6875rem] font-semibold tracking-[0.12em] text-action-foreground uppercase hover:bg-action-hover"
            >
              Try again
            </Link>
          </div>
        </main>

        <AtelierFooter />
      </>
    );
  }
}

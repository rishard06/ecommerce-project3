import React from "react";
import Link from "next/link";
import ProductCard from "@/features/products/components/ProductCard";
import {
  ArrowDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { getCategories, getFeatureProducts, getProducts } from "@/lib/products";
import {
  decodeCursor,
  encodeCursor,
  isCursorPaginationEnabled,
  isSearchSort,
  supportsCursorPaging,
} from "@/features/products/search";
import { CategorySidebar } from "@/features/products/components/CategorySidebar";
import FeaturedProductsRow from "@/features/products/components/FeaturedProductsRow";
import { SortControl } from "@/features/products/components/SortControl";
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

  const buildHref = (nextSkip: number, nextCursor?: string) => {
    const query = new URLSearchParams();
    if (currentCategory) query.set("category", currentCategory);
    if (q) query.set("q", q);
    if (sort) query.set("sort", sort);
    // `skip` stays on cursor hrefs: it keeps the page counter and the
    // offset fallback correct, while the server prefers the cursor.
    query.set("skip", String(Math.max(0, nextSkip)));
    if (nextCursor) query.set("cursor", nextCursor);
    return `/products?${query.toString()}`;
  };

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
    const hasPrevious = skip > 0;
    const hasNext = skip + limit < total;
    const lastProduct = products[products.length - 1];
    // Next is the only forward hop, so it is the only link that carries a
    // cursor. "Previous" keeps the offset link (a cursor is forward-only, and
    // the products behind it are already known).
    const nextCursor =
      cursorEnabled && supportsCursorPaging(sort) && lastProduct
        ? encodeCursor(lastProduct.slug)
        : undefined;

    const categoryName = currentCategory?.replace(/-/g, " ");

    // Field-note span: a sorted view owns a full-width band at the end; a
    // six-plus browse closes its row after the sixth card; a short page fills
    // the leftover row (md halves for n=2/4, full rows otherwise).
    const fieldNoteSpan = sortedView
      ? FIELD_NOTE_SORTED_SPAN
      : products.length >= 6
        ? "md:col-span-6 lg:col-span-8"
        : products.length === 2 || products.length === 4
          ? "md:col-span-6 lg:col-span-12"
          : "md:col-span-12 lg:col-span-12";

    // The cream specimen panel is decoupled from the featured rail. Precedence
    // (R4): an active sort wins and renders the band last; a category/search
    // filter without a sort hides it; the plain browse keeps it after the
    // sixth object (or last on a short page).
    const showFieldNote = sortedView || (!filteredView && products.length > 0);
    const fieldNotes = showFieldNote ? (
      <li
        className={cn("reveal min-w-0", fieldNoteSpan)}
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
      <main id="products-content" tabIndex={-1} className="scroll-mt-24">
        <a
          href="#catalogue"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:inline-flex focus:min-h-11 focus:cursor-pointer focus:items-center focus:rounded-full focus:bg-action focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-action-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          Skip to products
        </a>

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
                A small, deliberate collection of everyday essentials — chosen
                for the way they wear, and repaired so they stay.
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

        {/* Zone 3 — sticky filter bar: real category links + server sort.
            The +18px clears the nav's scrolled growth (pt-[18px]). */}
        <div className="sticky top-[calc(var(--nav-h)+18px)] z-30 border-y border-line bg-background/90 backdrop-blur-md">
          <div className="shell flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
            <div
              role="search"
              aria-label="Filter objects by category"
              className="order-2 w-full min-w-0 flex-1 [&>nav]:mt-0 [&>nav]:mb-0 md:order-1 md:w-auto"
            >
              <CategorySidebar
                categories={categories}
                currentCategory={currentCategory}
              />
            </div>
            <div className="no-scrollbar order-1 w-full min-w-0 overflow-x-auto md:order-2 md:w-auto md:overflow-visible">
              <SortControl
                currentCategory={currentCategory}
                currentQuery={q}
                currentSort={sort ?? "relevance"}
              />
            </div>
          </div>
        </div>

        {/* Zone 4 — edit header, asymmetric 12-column gallery. */}
        <section
          id="catalogue"
          aria-labelledby="products-edit-title"
          tabIndex={-1}
          className="shell mt-8 scroll-mt-[calc(var(--nav-h)+6rem)] pb-20 md:mt-10 md:pb-28"
        >
          <div className="grid items-end gap-4 pt-8 md:grid-cols-[minmax(0,1fr)_auto] md:gap-8 md:pt-10">
            <div>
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
            <p
              className="text-[0.6875rem] tracking-[0.14em] text-gray-tertiary uppercase md:pb-2"
              aria-live="polite"
            >
              Showing {Math.min(skip + 1, total)}–
              {Math.min(skip + products.length, total)} of {total}
            </p>
          </div>

          {showFeatured && <FeaturedProductsRow products={featured} />}

          {products.length > 0 ? (
            <ul
              role="list"
              className="mt-8 grid grid-cols-1 items-stretch gap-[clamp(0.75rem,1.35vw,1.125rem)] md:mt-10 md:grid-cols-12"
            >
              {products.map((product, position) => {
                const emphasis = sortedView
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
                );

                return (
                  <React.Fragment key={product.slug}>
                    <li
                      className={cn("reveal min-w-0", span)}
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
                          !sortedView && position === 0
                            ? "horizontal"
                            : undefined
                        }
                        imageSizes={
                          !sortedView &&
                          position === 0 &&
                          products.length === 1
                            ? "(min-width: 1288px) 682px, (min-width: 1024px) 55vw, (min-width: 768px) 100vw, 100vw"
                            : undefined
                        }
                        preload={!showFeatured && position === 0}
                      />
                    </li>

                    {/* After the sixth object: 4 + 8 completes the V1 row. */}
                    {!sortedView && !filteredView && position === 5 && fieldNotes}
                  </React.Fragment>
                );
              })}

              {/* Short browse: the note fills the last row. */}
              {!sortedView && !filteredView && products.length < 6 && fieldNotes}

              {/* A sort moves the note to a full-width band at the end. */}
              {sortedView && fieldNotes}
            </ul>
          ) : (
            <div className="mt-10 flex min-h-[26rem] flex-col items-center justify-center gap-4 rounded-[1.25rem] border border-dashed border-line-strong bg-panel px-6 py-16 text-center">
              <p className="text-[0.6875rem] font-medium tracking-[0.18em] text-gray-tertiary uppercase">
                Objects — the edit
              </p>
              <p className="max-w-[38ch] font-display text-[clamp(1.5rem,2.4vw,2rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-gray-primary">
                {q
                  ? `No products found for “${q}”.`
                  : "No products in this category yet."}
              </p>
              <Link
                href="/products"
                className="press mt-2 inline-flex min-h-12 items-center rounded-full bg-action px-5 text-[0.6875rem] font-semibold tracking-[0.12em] text-action-foreground uppercase hover:bg-action-hover"
              >
                View all products
              </Link>
            </div>
          )}

          <nav
            aria-label="Pagination"
            className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line-strong py-5 md:mt-16"
          >
            <p className="font-display text-2xl leading-none font-semibold tracking-[-0.02em] text-gray-primary tabular-nums">
              Page {Math.floor(skip / limit) + 1}
            </p>

            <div className="flex items-center gap-2">
              {hasPrevious ? (
                <Link
                  href={buildHref(skip - limit)}
                  className="press inline-flex min-h-12 items-center gap-1.5 rounded-full border border-line-strong px-5 text-[0.6875rem] font-semibold tracking-[0.12em] text-gray-secondary uppercase transition-colors hover:bg-panel-2 hover:text-gray-primary"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                  Previous
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="inline-flex min-h-12 cursor-not-allowed items-center gap-1.5 rounded-full border border-line/60 px-5 text-[0.6875rem] font-semibold tracking-[0.12em] text-gray-quaternary/70 uppercase"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                  Previous
                </span>
              )}

              {hasNext ? (
                <Link
                  href={buildHref(skip + limit, nextCursor)}
                  className="press inline-flex min-h-12 items-center gap-1.5 rounded-full border border-line-strong px-5 text-[0.6875rem] font-semibold tracking-[0.12em] text-gray-secondary uppercase transition-colors hover:bg-panel-2 hover:text-gray-primary"
                >
                  Next
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="inline-flex min-h-12 cursor-not-allowed items-center gap-1.5 rounded-full border border-line/60 px-5 text-[0.6875rem] font-semibold tracking-[0.12em] text-gray-quaternary/70 uppercase"
                >
                  Next
                  <ChevronRight className="size-4" aria-hidden="true" />
                </span>
              )}
            </div>
          </nav>
        </section>
      </main>
    );
  } catch (error) {
    console.error("Error loading products:", error);
    return (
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
    );
  }
}

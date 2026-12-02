"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Heart, Plus, X } from "lucide-react";
import { useCartStore } from "@/lib/store/cart-store";
import { useFavoritesStore } from "@/lib/store/favorites-store";
import { motion, useReducedMotion } from "motion/react";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { formatCents } from "@/lib/money";

/**
 * Editorial product card (V1 Editorial Gallery).
 *
 * `featured` keeps the homepage bento's 2x2 bestseller tile untouched. The
 * default branch is the catalogue card: 4:3 media, numbered corner, display
 * title, and a footer with the price and a single add action. The gallery
 * hero can split media and copy horizontally at 1080px (the mockup's own
 * card-internal breakpoint, not Tailwind's `lg`), so the 7/12 opening
 * spread stays tall enough to lead without becoming a full-screen block.
 * Only the hero card spends lime on its CTA, so the accent stays inside its
 * per-viewport budget.
 */
export default function ProductCard({
  slug,
  variantId,
  title,
  priceCents,
  image,
  description,
  isPopular,
  featured = false,
  categoryName,
  index,
  emphasis,
  layout = "vertical",
  preload = false,
  imageSizes,
}: {
  slug: string;
  variantId: string;
  title: string;
  priceCents: number;
  image: string;
  description: string;
  isPopular?: boolean;
  /** Renders the catalog bento's 2x2 bestseller tile (t1). */
  featured?: boolean;
  /** Category shown in the card's micro line. */
  categoryName?: string;
  /** 1-based position in the edit; renders the corner index. */
  index?: number;
  /** Editorial scale inside the asymmetric gallery. */
  emphasis?: "hero" | "feature";
  /**
   * Stacks media over copy. `horizontal` is the gallery hero split at 1080px;
   * `list` is the index row split at 681px with a fixed thumbnail.
   */
  layout?: "vertical" | "horizontal" | "list";
  /** Marks the LCP image: eager + high fetch priority. */
  preload?: boolean;
  /** Override the responsive `sizes` for rails or a full-width hero slot. */
  imageSizes?: string;
}) {
  const addItem = useCartStore((state) => state.addItem);
  const { toggleFavorite, isFavorite } = useFavoritesStore();
  const { data: session } = useSession();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const [dialogStatus, setDialogStatus] = React.useState("");

  // The favorites store is persisted to localStorage, which does not exist
  // during SSR — the server always renders "not favorited". Gate on mount so
  // the first client render matches the server HTML (NavBar, MobileMenu,
  // favorites page, and cart components all use this same pattern).
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    setMounted(true);
  }, []);

  const favorited = mounted && isFavorite(slug);
  const productHref = `/products/${slug}`;
  const indexLabel =
    typeof index === "number" ? String(index).padStart(2, "0") : undefined;
  const metaLabel = [categoryName, indexLabel ? `No. ${indexLabel}` : undefined]
    .filter(Boolean)
    .join(" — ");
  const isHero = emphasis === "hero";
  const isFeature = emphasis === "feature";
  const isHorizontal = layout === "horizontal";
  const isList = layout === "list";
  // Mockup panels: the media recess alternates panel/panel-2 by list position
  // parity, anchored to the hero so adjacent cards never share a tone. Cards
  // rendered outside the numbered gallery (no index) keep the original
  // panel-2 recess.
  const mediaTone =
    !isHero && typeof index === "number" && index % 2 === 0
      ? "bg-panel"
      : "bg-panel-2";
  // Match the rendered slot width so the browser never downloads a 33vw
  // asset for the 7/12 hero (or vice versa). The horizontal hero's media is
  // 52% of the card and only splits from 1080px; a list row is a fixed
  // thumbnail (clamp 9-15rem) that splits from 681px.
  const responsiveSizes =
    imageSizes ??
    (isList
      ? "(min-width: 1288px) 240px, (min-width: 681px) 18vw, 100vw"
      : isHorizontal
        ? "(min-width: 1288px) 400px, (min-width: 1080px) 32vw, (min-width: 768px) 100vw, 100vw"
        : isHero
          ? "(min-width: 1024px) 58vw, (min-width: 768px) 100vw, 100vw"
          : isFeature
            ? "(min-width: 1024px) 42vw, (min-width: 768px) 50vw, 100vw"
            : "(min-width: 1024px) 31vw, (min-width: 768px) 50vw, 100vw");

  function addToCart(): boolean {
    if (!session) {
      router.push("/login");
      return false;
    }

    addItem({
      variantId,
      productSlug: slug,
      title,
      priceCents,
      image,
    });
    return true;
  }

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart();
  };

  const handleQuickAdd = () => {
    if (addToCart()) {
      setDialogStatus(`${title} added to cart.`);
    }
  };

  const handleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!session) {
      router.push("/login");
      return;
    }

    toggleFavorite({
      productSlug: slug,
      variantId,
      title,
      priceCents,
      image,
      description,
    });
  };

  const handleOpenQuickView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (typeof dialogRef.current?.showModal === "function") {
      dialogRef.current.showModal();
    }
  };

  if (featured) {
    return (
      <motion.article
        data-tile="t1"
        className="bento-card group relative col-span-2 row-span-2 flex h-full flex-col overflow-clip rounded-[1.25rem] border border-line bg-[linear-gradient(150deg,var(--panel-2),var(--panel))] p-5 max-[540px]:col-span-1 max-[540px]:row-span-1 max-[540px]:min-h-[420px]"
        // Transform-only tactile feedback: the card lifts on hover and
        // compresses while pressed. The CSS hover lift is gone so motion owns
        // the transform outright; box-shadow stays a CSS transition.
        whileHover={prefersReducedMotion ? undefined : { y: -4 }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.975 }}
        transition={prefersReducedMotion ? undefined : spring.smooth}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -right-14 size-[340px] rounded-full bg-action/20 blur-2xl"
        />

        {/* A single overlay link keeps the whole card clickable without nesting
            interactive elements inside an anchor. */}
        <Link
          href={productHref}
          className="absolute inset-0 z-0 cursor-pointer rounded-[1.25rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label={`View ${title}`}
        />

        <div className="relative">
          <button
            type="button"
            onClick={handleFavorite}
            aria-label={favorited ? `Remove ${title} from favorites` : `Save ${title} to favorites`}
            aria-pressed={favorited}
            className="absolute top-4 right-4 z-20 flex size-11 cursor-pointer items-center justify-center rounded-full border border-border bg-surface-light text-gray-secondary shadow-soft backdrop-blur-md transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <motion.span
              animate={prefersReducedMotion ? undefined : { scale: favorited ? 1.12 : 1 }}
              transition={spring.snappy}
              className="flex"
            >
              <Heart
                className={cn("size-5", favorited && "text-destructive")}
                fill={favorited ? "currentColor" : "none"}
                aria-hidden="true"
              />
            </motion.span>
          </button>

          {isPopular && (
            <span className="absolute top-4 left-4 z-20 rounded-full bg-action/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-action-foreground shadow-soft">
              Popular
            </span>
          )}

          <Link
            href={productHref}
            className="pointer-events-none block"
            aria-hidden="true"
            tabIndex={-1}
          >
            <div
              data-product-art="true"
              className="relative aspect-[3/1] max-h-[220px] w-full overflow-clip"
            >
              <Image
                src={image}
                alt={title}
                fill
                sizes="(min-width: 981px) 50vw, 100vw"
                className={cn(
                  "object-contain p-4",
                  !prefersReducedMotion &&
                    "transition-transform duration-[180ms] ease-out-quart group-hover:scale-[1.03]",
                )}
              />
            </div>
          </Link>
        </div>

        <div className="pointer-events-none relative z-10 flex flex-1 flex-col p-0 pt-3">
          <h3 className="mb-1.5 line-clamp-1 font-display text-2xl font-semibold tracking-[-0.02em] text-gray-primary">
            {title}
          </h3>
          <p className="line-clamp-2 flex-1 text-sm leading-relaxed text-gray-tertiary">
            {description}
          </p>

          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="font-display text-2xl tabular-nums tracking-tight text-accent-text">
              {formatCents(priceCents)}
            </span>
            <Button
              size="icon"
              className="pointer-events-auto relative z-20 size-11 rounded-full bg-action text-action-foreground shadow-soft hover:bg-action-hover"
              onClick={handleAddToCart}
              aria-label={`Add ${title} to cart`}
            >
              <Plus className="size-5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </motion.article>
    );
  }

  return (
    <motion.article
      className={cn(
        "catalogue-card group relative flex h-full min-w-0 flex-col overflow-clip rounded-[1.25rem] border border-line bg-panel",
        isHero && "bg-panel-2",
        isHorizontal &&
          "min-[1080px]:grid min-[1080px]:grid-cols-[1.04fr_0.96fr]",
        isList &&
          "min-[681px]:grid min-[681px]:grid-cols-[clamp(9rem,18vw,15rem)_minmax(0,1fr)]",
        !prefersReducedMotion &&
          "transition-[border-color,box-shadow] duration-300 ease-out-quart hover:border-line-strong hover:shadow-lift",
      )}
      whileHover={prefersReducedMotion ? undefined : { y: -3 }}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.975 }}
      transition={prefersReducedMotion ? undefined : spring.smooth}
    >
      <Link
        href={productHref}
        className="absolute inset-0 z-0 rounded-[1.25rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        aria-label={`View ${title}`}
      />

      <div
        data-card-media="true"
        className={cn(
          "relative overflow-clip border-b border-line p-2",
          mediaTone,
          isHorizontal &&
            "min-[1080px]:min-h-[25rem] min-[1080px]:border-r min-[1080px]:border-b-0 min-[1080px]:p-3",
          isList &&
            "min-[681px]:border-r min-[681px]:border-b-0 min-[681px]:p-3",
        )}
      >
        <Link
          href={productHref}
          className={cn(
            "pointer-events-none block",
            isHorizontal && "min-[1080px]:absolute min-[1080px]:inset-0",
            isList && "min-[681px]:absolute min-[681px]:inset-0",
          )}
          aria-hidden="true"
          tabIndex={-1}
        >
          <Image
            src={image}
            alt={title}
            width={800}
            height={600}
            sizes={responsiveSizes}
            // Next 16 recommends eager + fetchPriority over `preload` when
            // the first card is the LCP candidate.
            loading={preload ? "eager" : "lazy"}
            fetchPriority={preload ? "high" : undefined}
            className={cn(
              "aspect-[4/3] w-full rounded-[1.25rem] object-cover",
              isHorizontal && "min-[1080px]:aspect-auto min-[1080px]:size-full",
              isList && "min-[681px]:aspect-auto min-[681px]:size-full",
              !prefersReducedMotion &&
                "transition-transform duration-300 ease-out-quart group-hover:scale-[1.035]",
            )}
          />
        </Link>

        {indexLabel && (
          <span
            aria-hidden="true"
            className="absolute top-3 left-3 z-20 grid size-11 place-items-center rounded-full border border-line-strong bg-panel/90 font-display text-xs leading-none tracking-[0.1em] text-foreground backdrop-blur-sm"
          >
            {indexLabel}
          </span>
        )}

        <button
          type="button"
          onClick={handleFavorite}
          aria-label={favorited ? `Remove ${title} from favorites` : `Save ${title} to favorites`}
          aria-pressed={favorited}
          className="absolute top-3 right-3 z-20 flex size-11 cursor-pointer items-center justify-center rounded-full border border-line-strong bg-panel/90 text-foreground transition-[background-color,border-color,color,transform] duration-150 hover:border-specimen hover:bg-specimen hover:text-action-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.975] motion-reduce:transition-none motion-reduce:active:scale-100"
        >
          <motion.span
            animate={prefersReducedMotion ? undefined : { scale: favorited ? 1.12 : 1 }}
            transition={spring.snappy}
            className="flex"
          >
            <Heart
              className={cn("size-5", favorited && "text-destructive")}
              fill={favorited ? "currentColor" : "none"}
              aria-hidden="true"
            />
          </motion.span>
        </button>

        <button
          type="button"
          onClick={handleOpenQuickView}
          aria-haspopup="dialog"
          aria-label={`Quick view: ${title}`}
          className="absolute right-3 bottom-3 z-20 grid size-11 cursor-pointer place-items-center rounded-full border border-line-strong bg-panel/90 text-foreground transition-[background-color,border-color,color,transform] duration-150 hover:border-specimen hover:bg-specimen hover:text-action-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.975] motion-reduce:transition-none motion-reduce:active:scale-100"
        >
          <ArrowUpRight className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div
          className={cn(
            "pointer-events-none relative z-10 flex flex-1 flex-col px-4 pt-4 md:px-5 md:pt-5",
            isHorizontal && "min-[1080px]:justify-center",
            isList && "min-[681px]:justify-center",
          )}
        >
          {(metaLabel || isPopular) && (
            <div className="flex items-center justify-between gap-3">
              {metaLabel ? (
                <p className="text-[0.625rem] font-medium tracking-[0.16em] text-gray-tertiary uppercase">
                  {metaLabel}
                </p>
              ) : (
                <span />
              )}
              {isPopular && (
                <span className="inline-flex shrink-0 items-center rounded-full border border-line px-2.5 py-1 text-[0.5625rem] font-semibold tracking-[0.14em] text-gray-tertiary uppercase">
                  Popular
                </span>
              )}
            </div>
          )}

          <h3
            className={cn(
              "mt-2.5 font-display leading-[1.04] font-semibold tracking-[-0.025em] text-gray-primary",
              isHero
                ? "text-[clamp(1.875rem,2.6vw,2.75rem)]"
                : isFeature
                  ? "text-[clamp(1.5rem,2vw,2rem)]"
                  : "text-[clamp(1.25rem,1.7vw,1.5rem)]",
            )}
          >
            {title}
          </h3>

          <p className="mt-2.5 line-clamp-2 max-w-[48ch] text-[0.9375rem] leading-[1.55] text-ink-2">
            {description}
          </p>
        </div>

        <div className="pointer-events-none relative z-10 mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line-soft px-4 py-3.5 md:px-5 md:py-4">
          <span
            className={cn(
              "font-display tabular-nums tracking-[0.005em] text-accent-text",
              isHero ? "text-[1.75rem]" : "text-[1.5rem]",
            )}
          >
            {formatCents(priceCents)}
          </span>
          <Button
            size="icon"
            onClick={handleAddToCart}
            aria-label={`Add ${title} to cart`}
            className={cn(
              "pointer-events-auto relative z-20 size-11 rounded-full",
              isHero
                ? "bg-action text-action-foreground hover:bg-action-hover focus-visible:ring-foreground"
                : "border border-line-strong bg-transparent text-gray-primary hover:border-specimen hover:bg-specimen hover:text-action-foreground",
            )}
          >
            <Plus className="size-5" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Native <dialog>: focus trapping, Esc, and light dismiss for free.
          The scrim and material live in `.catalogue-qv` (globals.css). */}
      <dialog
        ref={dialogRef}
        className="catalogue-qv m-auto max-h-[90dvh] w-[min(57.5rem,calc(100vw_-_2rem))] overflow-auto overscroll-contain p-0"
        aria-label={`${title} — quick view`}
        onClick={(event) => {
          // Clicks that land on the dialog element itself are backdrop clicks.
          if (event.target === event.currentTarget) {
            dialogRef.current?.close();
          }
        }}
        onClose={() => setDialogStatus("")}
      >
        <div className="relative grid md:grid-cols-[1.02fr_0.98fr]">
          <form method="dialog" className="absolute top-3 right-3 z-10">
            <button
              type="submit"
              className="grid size-11 cursor-pointer place-items-center rounded-full border border-line-strong bg-panel/90 text-foreground transition-[background-color,border-color,color,transform] duration-150 hover:border-specimen hover:bg-specimen hover:text-action-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.975] motion-reduce:transition-none motion-reduce:active:scale-100"
              aria-label="Close quick view"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </form>

          <div className="border-b border-line bg-panel-2 md:border-r md:border-b-0">
            <Image
              src={image}
              alt=""
              width={800}
              height={600}
              sizes="(min-width: 768px) 50vw, 92vw"
              className="aspect-[4/3] w-full object-cover saturate-[.78] contrast-[1.02] md:aspect-auto md:h-full"
            />
          </div>

          <div className="flex flex-col gap-4 p-5 md:p-8">
            <div className="flex flex-wrap items-center gap-2">
              {categoryName && (
                <p className="text-[0.6875rem] font-medium tracking-[0.18em] text-gray-tertiary uppercase">
                  {categoryName}
                </p>
              )}
              {isPopular && (
                <span className="rounded-full border border-line px-2.5 py-1 text-[0.5625rem] font-semibold tracking-[0.14em] text-gray-tertiary uppercase">
                  Popular
                </span>
              )}
            </div>

            <h2 className="font-display text-[clamp(1.75rem,3vw,2.75rem)] leading-none tracking-[-0.03em] text-gray-primary">
              {title}
            </h2>
            <p className="font-display text-2xl tabular-nums text-accent-text">
              {formatCents(priceCents)}
            </p>
            <p className="text-[0.9375rem] leading-relaxed text-ink-2">{description}</p>

            <div className="mt-auto flex flex-col gap-3 border-t border-line pt-4">
              <p
                role="status"
                aria-live="polite"
                className="min-h-5 text-xs text-ink-2"
              >
                {dialogStatus}
              </p>
              <Button
                onClick={handleQuickAdd}
                className="h-12 w-full rounded-full bg-action text-xs font-semibold tracking-[0.12em] text-action-foreground uppercase hover:bg-action-hover focus-visible:ring-foreground"
              >
                Add to cart
                <Plus className="size-4" aria-hidden="true" />
              </Button>
              <p className="text-[0.6875rem] tracking-[0.06em] text-gray-tertiary uppercase">
                Free shipping · Secure checkout
              </p>
            </div>
          </div>
        </div>
      </dialog>
    </motion.article>
  );
}

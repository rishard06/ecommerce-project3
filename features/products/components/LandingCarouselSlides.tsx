"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ImageOff } from "lucide-react";
import { useReducedMotion } from "motion/react";

import { cn } from "@/lib/utils";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";
import type { LandingCarouselSlide } from "./landing-carousel-data";

/** Two-digit shelf number ("01"), shared by the ghost, stamp, badge, and rail. */
function pad(value: number) {
  return String(value).padStart(2, "0");
}

/**
 * Splits a real product title so only its last word takes the mockup's serif
 * italic accent. The heading still reads as one sentence for screen readers.
 */
function splitLastWord(title: string) {
  const words = title.trim().split(/\s+/);
  const accent = words.pop() ?? "";
  return { lead: words.join(" "), accent };
}

/**
 * Real catalog rating, formatted like the mockup's spec value: "4.8 / 5".
 * The schema defaults to 0 for unrated rows, so 0 is "unknown", not "0.0 / 5".
 */
function formatRating(rating: number) {
  if (rating <= 0) return "—";
  return `${rating.toFixed(1)} / 5`;
}

/**
 * Manual carousel: the shopper moves between slides with the arrows, the
 * segmented rail, or Home/End. Nothing advances on its own, so a slide stays
 * put until it is asked to move.
 *
 * Every slide is a real catalog product (`slides` is the mapped catalog row):
 * the copy, specs, and specimen stamps carry only real facts — no invented
 * material or finish — and the cream plate comes from the `--specimen` token.
 */
export default function LandingCarouselSlides({
  slides,
}: {
  slides: LandingCarouselSlide[];
}) {
  const [api, setApi] = React.useState<CarouselApi>();
  const [current, setCurrent] = React.useState(0);
  const prefersReducedMotion = useReducedMotion();

  const total = slides.length;
  const activeSlide = slides[current] ?? slides[0];

  /* Focus bookkeeping: Embla inerts the old slide on every select, which would
     drop keyboard focus to <body>. Both refs let the select handler (bound to
     `api` only) read the live selection without capturing a stale render. */
  const stageRef = React.useRef<HTMLDivElement>(null);
  const currentRef = React.useRef(0);
  const restoreFocusRef = React.useRef(false);

  React.useEffect(() => {
    if (!api) return;

    const onSelect = () => {
      const next = api.selectedScrollSnap();
      const previous = currentRef.current;

      if (next !== previous) {
        const items = stageRef.current?.querySelectorAll<HTMLElement>(
          '[data-slot="carousel-item"]',
        );

        /* Only follow focus that the carousel itself is about to inert: a
           shopper on the rail or the arrows keeps their own control. */
        if (items?.[previous]?.contains(document.activeElement)) {
          restoreFocusRef.current = true;
        }

        currentRef.current = next;
      }

      setCurrent(next);
    };

    onSelect();
    api.on("select", onSelect);
    api.on("reInit", onSelect);

    return () => {
      api.off("select", onSelect);
      api.off("reInit", onSelect);
    };
  }, [api]);

  React.useEffect(() => {
    if (!restoreFocusRef.current) return;
    restoreFocusRef.current = false;

    const items = stageRef.current?.querySelectorAll<HTMLElement>(
      '[data-slot="carousel-item"]',
    );
    items?.[current]?.querySelector<HTMLAnchorElement>("a")?.focus({
      preventScroll: true,
    });
  }, [current]);

  const goTo = React.useCallback(
    (index: number) => {
      const target = Math.min(Math.max(index, 0), total - 1);
      currentRef.current = target;
      setCurrent(target);
      api?.scrollTo(target);
    },
    [api, total],
  );

  /* ArrowLeft/Right stay with the Carousel primitives (keydown capture). */
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Home") {
      event.preventDefault();
      goTo(0);
    } else if (event.key === "End") {
      event.preventDefault();
      goTo(total - 1);
    }
  };

  return (
    <Carousel
      aria-label="The keep list objects"
      aria-describedby="landing-carousel-help"
      className="w-full"
      opts={{
        loop: true,
        align: "start",
        duration: prefersReducedMotion ? 0 : 28,
      }}
      setApi={setApi}
      onKeyDown={handleKeyDown}
    >
      {/* Stage: one card on the panel surface, every slide inside it. */}
      <div
        ref={stageRef}
        className="relative overflow-hidden rounded-[clamp(18px,5vw,1.75rem)] border border-line bg-panel shadow-panel"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-20 h-0.5 w-[min(34%,360px)] bg-[linear-gradient(90deg,var(--action),transparent)] opacity-85"
        />

        <CarouselContent className="ml-0">
          {slides.map((slide, index) => {
            const isActive = index === current;
            const { lead, accent } = splitLastWord(slide.title);

            return (
              <CarouselItem
                key={slide.slug}
                aria-label={`${index + 1} of ${total}`}
                aria-hidden={!isActive || undefined}
                inert={!isActive || undefined}
                className="pl-0"
              >
                <Link
                  href={`/products/${slide.slug}`}
                  aria-label={`View ${slide.title}`}
                  className="group/slide grid min-w-0 grid-cols-1 items-start gap-0 rounded-[inherit] p-2.5 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset focus-visible:outline-none md:min-h-[clamp(540px,62vh,660px)] md:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] md:items-stretch md:gap-[clamp(18px,3vw,44px)] md:p-[clamp(18px,3.2vw,42px)]"
                >
                  {/* Specimen plate: cream paper, real product image on top. */}
                  <figure
                    data-slot="specimen"
                    className="relative order-1 m-0 aspect-[4/3] min-w-0 overflow-hidden rounded-[calc(var(--radius)-10px)] bg-specimen shadow-soft max-[520px]:aspect-square md:order-2 md:aspect-auto md:h-full md:rounded-[calc(var(--radius)-8px)]"
                  >
                    {slide.image ? (
                      <Image
                        src={slide.image}
                        alt={slide.alt}
                        fill
                        sizes="(min-width: 768px) 50vw, 100vw"
                        priority={index === 0}
                        className={cn(
                          "object-contain p-6 sm:p-8",
                          !prefersReducedMotion &&
                            "motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-out-quart motion-safe:group-hover/slide:scale-[1.025]",
                        )}
                      />
                    ) : (
                      <div className="flex size-full flex-col items-center justify-center gap-2 text-action-foreground/45">
                        <ImageOff className="size-10" aria-hidden="true" />
                        <span className="sr-only">No product image available</span>
                      </div>
                    )}

                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-2 rounded-[6px] border border-action-foreground/15 md:inset-3"
                    />

                    {/* Mockup corner ticks: two 8px L-brackets on TL and BR. */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-2 left-2 size-2 border-t border-l border-action-foreground/40 md:top-3 md:left-3"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-2 bottom-2 size-2 border-r border-b border-action-foreground/40 md:right-3 md:bottom-3"
                    />

                    <span
                      data-slot="media-stamp"
                      aria-hidden="true"
                      className="absolute top-3.5 left-3.5 inline-flex min-h-7 items-center rounded-full bg-action-foreground/90 px-2.5 py-1.5 font-mono text-[7.5px] font-semibold tracking-[0.14em] text-specimen uppercase shadow-soft sm:top-4 sm:left-4 sm:text-[8.5px]"
                    >
                      Shelf {pad(index + 1)} / {slide.categoryName}
                    </span>

                    <span
                      data-slot="media-badge"
                      aria-hidden="true"
                      className="absolute top-3.5 right-3.5 grid size-13 rotate-[7deg] place-items-center rounded-full bg-action text-action-foreground shadow-soft sm:top-4 sm:right-4 md:size-[66px]"
                    >
                      <small className="block text-center font-mono text-[6px] leading-none font-semibold tracking-[0.16em] uppercase">
                        No.{" "}
                      </small>
                      <b className="mt-0.5 block text-center font-display text-base leading-none font-black tracking-[-0.08em] md:text-[19px]">
                        {pad(index + 1)}
                      </b>
                    </span>

                    <span
                      data-slot="media-caption"
                      aria-hidden="true"
                      className="absolute bottom-3.5 left-3.5 inline-flex min-h-7 items-center gap-1.5 rounded-[7px] border border-action-foreground/10 bg-specimen/85 px-2.5 py-1.5 font-mono text-[7px] font-semibold tracking-[0.13em] text-action-foreground uppercase backdrop-blur-sm sm:bottom-4 sm:left-4 sm:text-[8px]"
                    >
                      <span className="size-1.5 rounded-full bg-action-foreground/55" />
                      {slide.price}
                    </span>
                  </figure>

                  {/* Copy: ghost number, real title, real specs, buy affordance. */}
                  <div className="relative order-2 flex min-w-0 flex-col justify-center py-[22px] md:order-1 md:py-[clamp(8px,1.3vw,20px)]">
                    <span
                      data-slot="slide-ghost"
                      aria-hidden="true"
                      className="pointer-events-none absolute top-10 -right-[0.02em] z-0 font-display text-[clamp(9rem,28vw,15rem)] leading-[0.7] font-black tracking-[-0.08em] text-accent-text/15 select-none md:top-auto md:-bottom-[0.16em] md:-left-[0.045em] md:right-auto md:text-[clamp(10rem,21vw,22rem)]"
                    >
                      {pad(index + 1)}
                    </span>

                    <div className="relative z-[1] mb-4.5 flex items-center justify-between gap-4 md:mb-[clamp(24px,4.4vh,52px)]">
                      <span className="inline-flex items-center gap-2.25 font-mono text-[10px] font-bold tracking-[0.18em] text-accent-text uppercase whitespace-nowrap">
                        <span
                          aria-hidden="true"
                          className="size-1.5 shrink-0 rounded-full bg-current ring-4 ring-accent-text/10"
                        />
                        {slide.categoryName}
                      </span>
                      <span
                        data-slot="slide-index"
                        aria-hidden="true"
                        className="font-mono text-[9.5px] tracking-[0.1em] whitespace-nowrap text-foreground/45"
                      >
                        No. {pad(index + 1)} / {pad(total)}
                      </span>
                    </div>

                    <h3 className="relative z-[1] m-0 mb-[15px] text-balance font-display text-[clamp(2.35rem,7.7vw,3.1rem)] leading-[0.89] font-black tracking-[-0.06em] text-foreground md:mb-[clamp(16px,2.4vh,24px)] md:text-[clamp(2.45rem,5.1vw,4.7rem)]">
                      {lead ? `${lead} ` : null}
                      <em className="inline-block pr-[0.05em] pb-[0.04em] font-display leading-[0.96] font-normal italic tracking-[-0.035em] text-accent-text">
                        {accent}
                      </em>
                    </h3>

                    <p className="relative z-[1] m-0 line-clamp-3 max-w-[48ch] text-sm leading-[1.68] text-foreground/70 md:max-w-[37ch] md:text-[clamp(13.5px,1.08vw,15px)]">
                      {slide.description}
                    </p>

                    <dl className="relative z-[1] mt-6 grid grid-cols-3 gap-2 border-t border-line pt-4 md:mt-[clamp(24px,4.4vh,46px)] md:gap-3 md:pt-[clamp(16px,2.4vh,22px)]">
                      {[
                        { label: "Category", value: slide.categoryName },
                        { label: "Price", value: slide.price },
                        { label: "Rating", value: formatRating(slide.rating) },
                      ].map((spec) => (
                        <div key={spec.label} className="min-w-0">
                          <dt className="mb-1 font-mono text-[8px] leading-[1.35] font-medium tracking-[0.16em] text-muted-foreground uppercase md:mb-[5px] md:text-[8.5px]">
                            {spec.label}
                          </dt>
                          <dd className="m-0 text-[11.5px] leading-[1.35] font-semibold text-foreground md:text-xs">
                            {spec.value}
                          </dd>
                        </div>
                      ))}
                    </dl>

                    <div className="relative z-[1] mt-5 flex flex-wrap items-center justify-between gap-4 md:mt-7">
                      <span className="font-display text-[clamp(1.25rem,2vw,1.6rem)] leading-none font-black tracking-[-0.04em] text-foreground tabular-nums">
                        {slide.price}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-text">
                        View product
                        <ArrowRight
                          className={cn(
                            "size-4",
                            !prefersReducedMotion &&
                              "transition-transform duration-200 ease-out-quart group-hover/slide:translate-x-0.5",
                          )}
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </div>
                </Link>
              </CarouselItem>
            );
          })}
        </CarouselContent>
      </div>

      {/* Rail: counter, segmented steps, round arrows. */}
      <div className="mt-3.5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-stretch md:gap-2.5">
        <div
          data-slot="carousel-counter"
          aria-hidden="true"
          className="order-2 flex items-baseline gap-1.5 px-1 font-mono text-[10px] tracking-[0.12em] text-foreground/45 md:order-1 md:px-1.5"
        >
          <b className="font-display text-xl leading-none font-black tracking-[-0.05em] text-foreground tabular-nums">
            {pad(current + 1)}
          </b>{" "}
          <span>/ {pad(total)}</span>
        </div>

        <div
          role="group"
          aria-label="Choose an object"
          className="order-1 col-span-2 grid gap-1 md:order-2 md:col-span-1 md:gap-1.5"
          style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
        >
          {slides.map((slide, index) => {
            const isActive = index === current;

            return (
              <button
                key={slide.slug}
                type="button"
                data-slot="step"
                aria-label={`Show object ${index + 1}: ${slide.title}`}
                aria-current={isActive ? "true" : undefined}
                onClick={() => goTo(index)}
                className={cn(
                  "group/step relative flex min-h-11 min-w-11 items-center justify-center gap-2 overflow-hidden rounded-xl border px-2.5 pt-2 pb-3 text-left transition-[color,background-color,border-color] duration-200 ease-out-quart focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none md:min-h-13 md:justify-start md:px-[11px]",
                  isActive
                    ? "border-action/48 bg-action/10 text-accent-text"
                    : "border-line bg-surface-light text-foreground/70 hover:border-line-strong hover:bg-action/5 hover:text-foreground",
                )}
              >
                <span
                  data-slot="step-num"
                  className="shrink-0 font-mono text-[10px] tracking-[0.06em] tabular-nums opacity-80 md:text-[9.5px]"
                >
                  {pad(index + 1)}
                </span>
                <span
                  data-slot="step-name"
                  className="hidden min-w-0 truncate text-xs font-bold tracking-[0.015em] md:block"
                >
                  {slide.title}
                </span>
                <span
                  aria-hidden="true"
                  className="absolute right-1.5 bottom-1 left-1.5 h-0.5 overflow-hidden rounded-full bg-foreground/8 md:right-2.5 md:left-2.5"
                >
                  <span
                    className={cn(
                      "block h-full rounded-full bg-action",
                      !prefersReducedMotion &&
                        "motion-safe:transition-[width] motion-safe:duration-500 motion-safe:ease-out-quart",
                      isActive ? "w-full" : "w-0",
                    )}
                  />
                </span>
              </button>
            );
          })}
        </div>

        <div className="order-3 flex items-center justify-end gap-2">
          <CarouselPrevious
            aria-label="Previous object"
            variant="ghost"
            size="icon"
            className="static top-auto left-auto size-11 translate-y-0 border-line-strong bg-panel text-foreground hover:border-action hover:bg-action hover:text-action-foreground focus-visible:ring-[3px] focus-visible:ring-ring/70 md:size-13"
          />
          <CarouselNext
            aria-label="Next object"
            variant="ghost"
            size="icon"
            className="static top-auto right-auto size-11 translate-y-0 border-line-strong bg-panel text-foreground hover:border-action hover:bg-action hover:text-action-foreground focus-visible:ring-[3px] focus-visible:ring-ring/70 md:size-13"
          />
        </div>
      </div>

      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        Object {current + 1} of {total}
        {activeSlide ? `: ${activeSlide.title}` : null}
      </p>

      <p id="landing-carousel-help" className="sr-only">
        Use the arrow keys to move between objects, Home and End to jump to the
        first and last, or swipe on a touch screen.
      </p>
    </Carousel>
  );
}

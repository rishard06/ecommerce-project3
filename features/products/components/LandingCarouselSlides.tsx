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

/** Two-digit slide index for the visible counter. */
function pad(value: number) {
  return String(value).padStart(2, "0");
}

/**
 * Manual carousel: the shopper moves between slides with the arrows, the
 * segmented rail, or Home/End. Nothing advances on its own, so a slide stays
 * put until it is asked to move.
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

  React.useEffect(() => {
    if (!api) return;

    const onSelect = () => setCurrent(api.selectedScrollSnap());
    onSelect();
    api.on("select", onSelect);
    api.on("reInit", onSelect);

    return () => {
      api.off("select", onSelect);
      api.off("reInit", onSelect);
    };
  }, [api]);

  const goTo = React.useCallback(
    (index: number) => {
      const target = Math.min(Math.max(index, 0), total - 1);
      setCurrent(target);
      api?.scrollTo(target);
    },
    [api, total],
  );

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
      aria-labelledby="landing-carousel-heading"
      className="w-full"
      opts={{
        loop: true,
        align: "start",
        duration: prefersReducedMotion ? 0 : 28,
      }}
      setApi={setApi}
      onKeyDown={handleKeyDown}
    >
      <CarouselContent>
        {slides.map((slide, index) => {
          const isActive = index === current;

          return (
            <CarouselItem
              key={slide.slug}
              aria-label={`${index + 1} of ${total}`}
              inert={!isActive || undefined}
            >
              <Link
                href={`/products/${slide.slug}`}
                aria-label={`View ${slide.title}`}
                className="group glass-component flex h-full flex-col overflow-hidden rounded-[1.75rem] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 md:h-[360px] md:flex-row"
              >
                <div className="relative h-60 w-full shrink-0 overflow-hidden border-line bg-surface-light md:h-full md:w-1/2 md:border-r">
                  {slide.image ? (
                    <Image
                      src={slide.image}
                      alt={slide.alt}
                      fill
                      sizes="(min-width: 768px) 50vw, 100vw"
                      priority={index === 0}
                      className={cn(
                        "object-contain p-8",
                        !prefersReducedMotion &&
                          "transition-transform duration-500 ease-out-quart group-hover:scale-[1.03]",
                      )}
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center">
                      <ImageOff
                        className="size-10 text-gray-quaternary"
                        aria-hidden="true"
                      />
                      <span className="sr-only">No product image available</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-center gap-3 p-6 sm:p-8">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-accent-text">
                    {slide.categoryName}
                  </span>
                  <h3 className="font-display text-[clamp(1.5rem,2.4vw,2.25rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-gray-primary">
                    {slide.title}
                  </h3>
                  <p className="line-clamp-2 text-sm leading-relaxed text-gray-secondary">
                    {slide.description}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-4">
                    <span className="text-lg font-semibold tabular-nums tracking-tight text-gray-secondary">
                      {slide.price}
                    </span>
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-accent-text">
                      View product
                      <ArrowRight
                        className={cn(
                          "size-4",
                          !prefersReducedMotion &&
                            "transition-transform duration-200 ease-out-quart group-hover:translate-x-0.5",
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

      <CarouselPrevious
        size="icon-lg"
        className="left-2 border-line bg-panel/80 text-gray-secondary backdrop-blur-sm hover:bg-secondary sm:left-3"
      />
      <CarouselNext
        size="icon-lg"
        className="right-2 border-line bg-panel/80 text-gray-secondary backdrop-blur-sm hover:bg-secondary sm:right-3"
      />

      <div className="mt-6 flex flex-col-reverse gap-4 md:mt-8 md:flex-row md:items-center md:justify-between md:gap-8">
        <div
          role="group"
          aria-label="Carousel pagination"
          className="flex w-full items-center gap-1 md:flex-1"
        >
          {slides.map((slide, index) => {
            const isActive = index === current;

            return (
              <button
                key={slide.slug}
                type="button"
                aria-label={`Show slide ${index + 1}: ${slide.title}`}
                aria-current={isActive ? "true" : undefined}
                onClick={() => goTo(index)}
                className="group/step flex h-11 min-w-11 flex-1 items-center rounded-full px-0.5 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "block h-1.5 w-full rounded-full motion-safe:transition-colors motion-safe:duration-200 motion-safe:ease-out-quart",
                    isActive
                      ? "bg-action"
                      : "bg-line-strong group-hover/step:bg-foreground/40",
                  )}
                />
              </button>
            );
          })}
        </div>

        <p
          data-slot="carousel-counter"
          aria-hidden="true"
          className="text-xs font-semibold tabular-nums tracking-[0.2em] text-foreground/60 md:text-right"
        >
          {pad(current + 1)}{" "}
          <span className="text-foreground/30">/</span> {pad(total)}
        </p>
      </div>

      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        Slide {current + 1} of {total}
        {activeSlide ? `: ${activeSlide.title}` : null}
      </p>
    </Carousel>
  );
}

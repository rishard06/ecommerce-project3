import { getFeatureProducts } from "@/lib/products";
import LandingCarouselSlides from "./LandingCarouselSlides";
import {
  LANDING_CAROUSEL_LIMIT,
  toLandingCarouselSlides,
} from "./landing-carousel-data";

/**
 * Landing carousel: highest-rated real catalog products, fetched on the server
 * and handed to the client only for embla (drag, autoplay, dots) and hooks.
 */
export default async function LandingCarousel() {
  const products = await getFeatureProducts(LANDING_CAROUSEL_LIMIT);
  const slides = toLandingCarouselSlides(products);

  if (slides.length === 0) return null;

  return (
    <section className="w-full px-4 pb-6 pt-2 sm:px-6 md:pb-10 md:pt-6">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-6 flex flex-col gap-2 border-b border-line pb-5 md:mb-8 md:flex-row md:items-end md:justify-between md:gap-8 md:pb-6">
          <div>
            <p className="text-[10.5px] font-semibold tracking-[0.22em] text-accent-text uppercase">
              Product highlights
            </p>
            <h2
              id="landing-carousel-heading"
              className="mt-2 font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.03] font-semibold tracking-[-0.035em] text-foreground"
            >
              The Keep List
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-foreground/70 md:text-right">
            Real catalog pieces, chosen for how they hold up over time.
          </p>
        </div>
        <LandingCarouselSlides slides={slides} />
      </div>
    </section>
  );
}

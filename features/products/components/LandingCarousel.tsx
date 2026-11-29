import { getFeatureProducts } from "@/lib/products";
import LandingCarouselSlides from "./LandingCarouselSlides";
import {
  LANDING_CAROUSEL_LIMIT,
  toLandingCarouselSlides,
} from "./landing-carousel-data";

/** Two-digit shelf count ("06 objects on the shelf"), never a fixed mockup value. */
function padCount(value: number) {
  return String(value).padStart(2, "0");
}

/** Small counts read better as words in the display heading ("Six things,"). */
const COUNT_WORDS = [
  "Zero",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
] as const;

function countWord(value: number) {
  return COUNT_WORDS[value] ?? String(value);
}

/**
 * Landing carousel: highest-rated real catalog products, fetched on the server
 * and handed to the client only for embla (drag, keys, rail) and hooks.
 *
 * The shell mirrors the approved keep-list mockup: eyebrow, display heading
 * with a serif italic accent, one editorial line, and two meta tiles. Every
 * colour is a semantic token, and the shelf count is real (`slides.length`),
 * so the header can never drift from what the carousel actually shows.
 */
export default async function LandingCarousel() {
  const products = await getFeatureProducts(LANDING_CAROUSEL_LIMIT);
  const slides = toLandingCarouselSlides(products);

  if (slides.length === 0) return null;

  const count = padCount(slides.length);

  return (
    <section
      aria-labelledby="landing-carousel-heading"
      className="relative isolate w-full overflow-clip bg-background px-4 pt-[44px] pb-[clamp(64px,8vw,116px)] sm:px-6 min-[601px]:pt-[clamp(52px,7vw,104px)]"
    >
      {/* Mockup glow wash: token-driven, static, and clipped by the section. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[-12%] -top-[18%] -z-10 h-[74%] bg-[radial-gradient(46%_62%_at_82%_4%,var(--hero-glow),transparent_72%),radial-gradient(34%_50%_at_6%_0%,var(--hero-glow),transparent_76%)] blur-[14px]"
      />

      <div className="mx-auto w-full max-w-7xl">
        <header className="mb-[clamp(30px,4vw,54px)] grid grid-cols-1 items-start gap-[26px] min-[880px]:grid-cols-[minmax(0,1.42fr)_minmax(260px,0.58fr)] min-[880px]:items-end min-[880px]:gap-[clamp(24px,4vw,64px)] min-[880px]:max-[1080px]:grid-cols-[minmax(0,1.25fr)_minmax(250px,0.75fr)]">
          <div>
            <p className="flex items-center gap-2.5 font-mono text-[10.5px] font-semibold tracking-[0.22em] text-accent-text uppercase">
              <span
                aria-hidden="true"
                className="h-px w-7 shrink-0 bg-accent-text"
              />
              The keep list
            </p>
            <h2
              id="landing-carousel-heading"
              className="mt-[18px] max-w-[12ch] text-balance font-display text-[clamp(2.5rem,12.4vw,3.6rem)] leading-[0.87] font-black tracking-[-0.06em] text-foreground min-[601px]:text-[clamp(3.6rem,6.6vw,6.1rem)]"
            >
              {countWord(slides.length)} things,{" "}
              <em className="inline-block pr-[0.04em] font-display font-normal italic leading-[0.94] tracking-[-0.035em] text-accent-text">
                kept close.
              </em>
            </h2>
          </div>

          <div className="grid min-w-0 grid-cols-1 items-start gap-[18px] pb-1.5 min-[601px]:grid-cols-[minmax(0,1.2fr)_minmax(220px,0.8fr)] min-[601px]:gap-[22px] min-[880px]:block">
            <p className="mb-0 max-w-[34ch] border-l border-line pl-[18px] text-[clamp(13.5px,1.15vw,15px)] leading-[1.68] text-foreground/70 min-[880px]:mb-5">
              A short shelf of what we&rsquo;d buy twice. Chosen for material,
              joinery, and the way it ages. No drop calendar, no countdown.
            </p>

            <div
              role="group"
              aria-label="The keep list in numbers"
              className="grid grid-cols-2 gap-2"
            >
              <div className="flex min-w-0 items-baseline gap-2.5 rounded-[14px] border border-line bg-card px-3 py-[11px] min-[601px]:px-3.5 min-[601px]:py-3">
                <b className="shrink-0 font-display text-[24px] leading-[0.9] font-black tracking-[-0.06em] text-foreground min-[601px]:text-[27px]">
                  {count}
                </b>
                <span className="font-mono text-[8.5px] leading-[1.45] tracking-[0.12em] text-foreground/60 uppercase">
                  objects on the shelf
                </span>
              </div>
              <div className="flex min-w-0 items-baseline gap-2.5 rounded-[14px] bg-action px-3 py-[11px] text-action-foreground min-[601px]:px-3.5 min-[601px]:py-3">
                <b className="shrink-0 font-display text-[24px] leading-[0.9] font-black tracking-[-0.06em] min-[601px]:text-[27px]">
                  0
                </b>
                <span className="font-mono text-[8.5px] leading-[1.45] tracking-[0.12em] text-action-foreground/75 uppercase">
                  seasonal drops
                </span>
              </div>
            </div>
          </div>
        </header>

        <LandingCarouselSlides slides={slides} />
      </div>
    </section>
  );
}

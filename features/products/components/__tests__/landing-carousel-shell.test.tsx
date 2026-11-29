import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Landing carousel section shell contract (Rework R1: keep-list mockup).
 *
 * The shell is a server component whose heading block is easy to regress into
 * a picture-only strip. These assertions pin the parts that matter: the section
 * is labelled by a real, visible h2 with the mockup's display treatment, the
 * eyebrow and editorial note match the approved copy, the shelf count is
 * derived from `slides.length` instead of a hardcoded "05", and every colour
 * comes from a semantic token. Source-level only: no render, no data.
 */

const SOURCE = readFileSync(
  path.join(
    process.cwd(),
    "features",
    "products",
    "components",
    "LandingCarousel.tsx",
  ),
  "utf8",
);

/** Strip comments before scanning source for forbidden patterns. */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");
}

const CODE = stripComments(SOURCE);

/** Everything the section renders above the client carousel: eyebrow, heading,
 * subcopy, meta tiles. Starts at the section tag so the null guard stays out. */
const HEADER_BLOCK = CODE.slice(
  CODE.indexOf("<section"),
  CODE.indexOf("<LandingCarouselSlides"),
);

/** Only the words a shopper reads: class names and tags removed, entities
 * decoded, whitespace collapsed. */
const HEADER_COPY = HEADER_BLOCK.replace(/className="[^"]*"/g, "")
  .replace(/&rsquo;/g, "'")
  .replace(/<[^>]*>/g, " ")
  .replace(/\s+/g, " ")
  .trim();

describe("landing carousel section shell", () => {
  it("labels the section with a visible h2 in the mockup's display treatment", () => {
    expect(CODE).toContain('aria-labelledby="landing-carousel-heading"');

    const h2 = CODE.match(/<h2\b[^>]*id="landing-carousel-heading"[^>]*>/);
    expect(h2, "the shell must render the labelled h2").not.toBeNull();
    expect(h2![0]).not.toContain("sr-only");
    expect(h2![0]).toContain("font-display");

    const h2Body = CODE.match(
      /<h2\b[^>]*id="landing-carousel-heading"[^>]*>([\s\S]*?)<\/h2>/,
    )?.[1];

    expect(h2Body).toContain("things,");
    // The count is a word ("Six things,") derived from the real slide count.
    expect(h2Body).toMatch(/countWord\(\s*slides\.length\s*\)/);
    // "kept close." is the serif italic accent, per the mockup.
    expect(h2Body).toMatch(/<em\b[^>]*>\s*kept close\.\s*<\/em>/);
  });

  it("keeps the mockup's eyebrow and drops the volume counter", () => {
    expect(HEADER_COPY).toContain("The keep list");
    expect(HEADER_COPY).not.toMatch(/vol\.?\s*\d/i);
    expect(HEADER_COPY).not.toMatch(/\b05\b/);
  });

  it("carries the approved editorial subcopy verbatim", () => {
    expect(HEADER_COPY).toContain(
      "A short shelf of what we'd buy twice. Chosen for material, joinery, and the way it ages. No drop calendar, no countdown.",
    );
  });

  it("derives the shelf count from slides.length instead of a hardcoded number", () => {
    // The null guard already mentions `slides.length`, so the call itself must
    // be bound to it: `padCount(5)` would otherwise pass every check below.
    expect(CODE).toMatch(/padCount\(\s*slides\.length\s*\)/);
    expect(CODE).toMatch(/padStart\(2,\s*"0"\)/);
    expect(HEADER_BLOCK).toContain("{count}");

    // The count has to land in the bg-card tile, inside its <b>, next to the
    // "objects on the shelf" label — not in the eyebrow or the aside.
    const countTile = HEADER_BLOCK.match(
      /<div className="[^"]*\bbg-card\b[^"]*">([\s\S]*?)<\/div>/,
    )?.[1];
    expect(countTile, "the count tile must be the bg-card tile").toBeTruthy();
    expect(countTile).toContain("{count}");
    expect(countTile).toContain("objects on the shelf");

    expect(HEADER_COPY).toContain("objects on the shelf");
    // The only literal number on the shelf is the brand's "0 seasonal drops".
    expect(HEADER_COPY).toContain("0 seasonal drops");
    expect(HEADER_COPY).not.toMatch(/\b05\b/);
  });

  it("paints the shell from semantic tokens only", () => {
    expect(CODE).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(CODE).toContain("var(--hero-glow)");
    expect(CODE).toMatch(/\bbg-background\b/);
    expect(CODE).toMatch(/\bborder-line\b/);
    expect(CODE).toMatch(/\bbg-card\b/);
    expect(CODE).toMatch(/\bbg-action\b/);
    expect(CODE).toMatch(/\btext-action-foreground\b/);
    expect(CODE).toMatch(/\btext-accent-text\b/);
  });

  it("stays static: no decorative animation on the shell", () => {
    expect(HEADER_BLOCK).not.toMatch(/\banimate-[a-z]/);
    expect(HEADER_BLOCK).not.toMatch(/\bautoplay\b/i);
  });

  it("keeps the max-w-7xl measure and delegates slides to the client carousel", () => {
    expect(CODE).toContain("max-w-7xl");
    expect(CODE).toContain("<LandingCarouselSlides slides={slides} />");
  });

  it("renders nothing when the catalog yields no slides", () => {
    expect(CODE).toMatch(/slides\.length === 0/);
    expect(CODE).toContain("return null");
  });
});

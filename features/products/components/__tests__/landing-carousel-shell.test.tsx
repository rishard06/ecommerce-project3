import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Landing carousel section shell contract (Task 2).
 *
 * The shell is a server component whose heading block is easy to regress into
 * a picture-only strip. These assertions pin the parts that matter: the section
 * keeps a real, visible h2 that names the carousel, the header copy carries no
 * hardcoded slide counter or invented specs, and the client slides still own
 * the actual carousel. Source-level only: no render, no data, no embla.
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
 * subcopy, rules. Starts at the section tag so the null guard stays out. */
const HEADER_BLOCK = CODE.slice(
  CODE.indexOf("<section"),
  CODE.indexOf("<LandingCarouselSlides"),
);

/** Only the words a shopper reads: class names and tags removed. */
const HEADER_COPY = HEADER_BLOCK.replace(/className="[^"]*"/g, "").replace(
  /<[^>]*>/g,
  " ",
);

describe("landing carousel section shell", () => {
  it("labels the carousel with a real section heading id", () => {
    expect(CODE).toContain('id="landing-carousel-heading"');
    expect(CODE).toMatch(/<h2\b[^>]*id="landing-carousel-heading"/);
  });

  it("keeps the h2 visible instead of screen-reader-only", () => {
    const h2 = CODE.match(/<h2\b[^>]*>/);

    expect(h2, "the shell must render an h2").not.toBeNull();
    expect(h2![0]).not.toContain("sr-only");

    const h2Text = CODE.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/);
    expect(h2Text?.[1]).toContain("Keep List");
  });

  it("states no slide count and no invented specs in the header copy", () => {
    expect(HEADER_COPY).not.toMatch(/\d/);
    expect(HEADER_COPY).not.toMatch(/no\.\s*0/i);
    expect(HEADER_COPY).not.toMatch(/manifesto|material|finish|\bsize\b/i);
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

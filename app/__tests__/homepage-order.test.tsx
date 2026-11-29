import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Homepage section order contract (Task 4).
 *
 * The landing carousel belongs between the ticker band and the featured
 * catalog: it is the second thing a visitor reads, and it must never be
 * pushed below the bento or dropped from the page. Reading the page source
 * keeps the assertion honest without rendering the whole async tree.
 */

const ROOT = process.cwd();
const PAGE_SRC = readFileSync(
  path.join(ROOT, "app", "(shop)", "page.tsx"),
  "utf8",
);

/** Index of the first occurrence of `Needle`, failing loudly when absent. */
function indexOf(needle: string): number {
  const index = PAGE_SRC.indexOf(needle);
  expect(index, `expected app/(shop)/page.tsx to contain ${needle}`).not.toBe(-1);
  return index;
}

describe("homepage section order", () => {
  it("imports the landing carousel from the products feature", () => {
    expect(PAGE_SRC).toContain(
      'import LandingCarousel from "@/features/products/components/LandingCarousel";',
    );
  });

  it("mounts the carousel after the ticker and before the featured catalog", () => {
    const ticker = indexOf("<Ticker items={TICKER_ITEMS} />");
    const carousel = indexOf("{carousel}");
    const catalog = indexOf("{catalog}");

    // Resolved like the catalog owner (not JSX) so jsdom contract tests
    // can render the page: async JSX suspends outside a real server.
    indexOf("const carousel = await LandingCarousel();");
    expect(carousel).toBeGreaterThan(ticker);
    expect(carousel).toBeLessThan(catalog);
  });

  it("keeps the craft band as the last section", () => {
    const catalog = indexOf("{catalog}");
    const craft = indexOf("<CraftBand />");

    expect(craft).toBeGreaterThan(catalog);
  });
});

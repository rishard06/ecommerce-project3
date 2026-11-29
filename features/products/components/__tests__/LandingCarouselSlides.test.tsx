// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { StorefrontProductSummary } from "@/features/catalog/server/catalog-view";
import LandingCarouselSlides from "../LandingCarouselSlides";
import { toLandingCarouselSlides } from "../landing-carousel-data";

/**
 * Embla (via the shared Carousel) observes slides with ResizeObserver, which
 * jsdom does not implement. A no-op observer is enough: these tests assert the
 * rendered slide semantics, not layout.
 */
class ResizeObserverStub implements ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

vi.stubGlobal("ResizeObserver", ResizeObserverStub);

/**
 * Embla also evaluates media-query options through `window.matchMedia` and
 * watches slide visibility with IntersectionObserver, neither of which jsdom
 * implements. No-op shims keep the real carousel mounted.
 */
vi.stubGlobal("matchMedia", (query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: () => {},
  removeListener: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => false,
}));

vi.stubGlobal(
  "IntersectionObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {
      return [];
    }
    takeRecords() {
      return [];
    }
  },
);

afterEach(cleanup);

function summary(
  index: number,
  overrides: Partial<StorefrontProductSummary> = {},
): StorefrontProductSummary {
  return {
    slug: `product-${index}`,
    title: `Product ${index}`,
    description: `Description ${index}`,
    priceCents: 6800,
    image: `/landing/product-${index}.webp`,
    rating: 5,
    categorySlug: "home",
    categoryName: "Home",
    defaultVariantId: `variant-${index}`,
    isPopular: true,
    ...overrides,
  };
}

function renderSlides(products: StorefrontProductSummary[]) {
  return render(
    <LandingCarouselSlides slides={toLandingCarouselSlides(products)} />,
  );
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/** Collapsed, entity-free text of an element (null-safe for narrow queries). */
function text(element: Element | null | undefined) {
  return (element?.textContent ?? "").replace(/\s+/g, " ").trim();
}

/** The manual carousel root; owns Home/End handling. */
function carouselRoot(container: HTMLElement) {
  const root = container.querySelector<HTMLElement>('[data-slot="carousel"]');
  if (!root) throw new Error("carousel root not rendered");
  return root;
}

function step(number: number) {
  return screen.getByRole("button", {
    name: new RegExp(`^Show object ${number}:`),
  });
}

function slideElements(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      '[data-slot="carousel-item"][aria-roledescription="slide"]',
    ),
  );
}

/** jsdom has no `inert` property, so read the rendered attribute instead. */
function isInert(element: HTMLElement) {
  return element.hasAttribute("inert");
}

/** Hidden slides leave the accessibility tree, not just the tab order. */
function isAriaHidden(element: HTMLElement) {
  return element.getAttribute("aria-hidden") === "true";
}

/** The real specs grid: Category / Price / Rating, no invented facts. */
function specsOf(slide: HTMLElement) {
  return Array.from(slide.querySelectorAll("dl > div")).map((row) => ({
    label: text(row.querySelector("dt")),
    value: text(row.querySelector("dd")),
  }));
}

/** Tailwind spacing token → px, so touch targets are asserted, not eyeballed. */
function touchTarget(element: HTMLElement) {
  let height = 0;
  let width = 0;

  for (const token of element.className.split(/\s+/)) {
    const match = /^(size|h|w|min-h|min-w)-(\d+)$/.exec(token);
    if (!match) continue;

    const px = Number(match[2]) * 4;
    const kind = match[1];

    if (kind === "size") {
      height = Math.max(height, px);
      width = Math.max(width, px);
    } else if (kind === "h" || kind === "min-h") {
      height = Math.max(height, px);
    } else {
      width = Math.max(width, px);
    }
  }

  return { height, width };
}

describe("LandingCarouselSlides", () => {
  it("labels the carousel distinctly from the section heading", () => {
    const { container } = renderSlides([summary(1), summary(2)]);
    const root = carouselRoot(container);

    expect(root.getAttribute("aria-label")).toBe("The keep list objects");
    // The section already owns `landing-carousel-heading`; reusing it here
    // would nest a second landmark with the same name.
    expect(root.getAttribute("aria-labelledby")).toBeNull();
  });

  it("links every slide to its product detail page", () => {
    const { container } = renderSlides([summary(1), summary(2)]);

    // Hidden slides are aria-hidden, so query the DOM, not the a11y tree.
    const first = container.querySelector<HTMLAnchorElement>(
      'a[aria-label="View Product 1"]',
    );
    const second = container.querySelector<HTMLAnchorElement>(
      'a[aria-label="View Product 2"]',
    );

    expect(first?.getAttribute("href")).toBe("/products/product-1");
    expect(second?.getAttribute("href")).toBe("/products/product-2");
  });

  it("shows an aria-hidden ghost number and a No. index on every slide", () => {
    const { container } = renderSlides([summary(1), summary(2), summary(3)]);
    const [first, second] = slideElements(container);

    const ghost = first.querySelector('[data-slot="slide-ghost"]');
    expect(text(ghost)).toBe("01");
    expect(ghost?.getAttribute("aria-hidden")).toBe("true");

    const index = second.querySelector('[data-slot="slide-index"]');
    expect(text(index)).toBe(`No. ${pad(2)} / ${pad(3)}`);
    expect(index?.getAttribute("aria-hidden")).toBe("true");
  });

  it("sets the full real title with only its last word in serif italic", () => {
    renderSlides([summary(1, { title: "Oak chopping board" })]);
    const heading = screen.getByRole("heading", { level: 3 });

    expect(text(heading)).toBe("Oak chopping board");

    const accent = heading.querySelector("em");
    expect(text(accent)).toBe("board");
    expect(accent?.className).toContain("italic");
    expect(accent?.className).toContain("font-display");
    expect(accent?.className).toContain("text-accent-text");
  });

  it("shows the real category, price, and rating instead of invented specs", () => {
    const { container } = renderSlides([
      summary(1, { categoryName: "Kitchen", priceCents: 6800, rating: 4.8 }),
    ]);
    const [slide] = slideElements(container);

    expect(specsOf(slide)).toEqual([
      { label: "Category", value: "Kitchen" },
      { label: "Price", value: "$68.00" },
      { label: "Rating", value: "4.8 / 5" },
    ]);

    for (const invented of ["Material", "Finish", "Size"]) {
      expect(slide.textContent).not.toContain(invented);
    }
  });

  it("stamps the specimen plate with the shelf number, category, and price", () => {
    const { container } = renderSlides([
      summary(1, { categoryName: "Kitchen", priceCents: 6800 }),
    ]);
    const [slide] = slideElements(container);

    expect(text(slide.querySelector('[data-slot="media-stamp"]'))).toBe(
      "Shelf 01 / Kitchen",
    );
    expect(text(slide.querySelector('[data-slot="media-badge"]'))).toBe(
      "No. 01",
    );
    expect(text(slide.querySelector('[data-slot="media-caption"]'))).toBe(
      "$68.00",
    );

    for (const decorated of ["media-stamp", "media-badge", "media-caption"]) {
      expect(
        slide.querySelector(`[data-slot="${decorated}"]`)?.getAttribute(
          "aria-hidden",
        ),
      ).toBe("true");
    }
  });

  it("names every step from the real title and truncates the visible label", () => {
    renderSlides([
      summary(1, { title: "Oak chopping board" }),
      summary(2, { title: "Cherry bedside table" }),
    ]);

    const first = step(1);
    expect(first.getAttribute("aria-label")).toBe(
      "Show object 1: Oak chopping board",
    );

    const name = first.querySelector('[data-slot="step-name"]');
    expect(text(name)).toBe("Oak chopping board");
    expect(name?.className).toContain("truncate");
    expect(text(first.querySelector('[data-slot="step-num"]'))).toBe("01");
  });

  it("marks only the active step with aria-current", () => {
    renderSlides([summary(1), summary(2), summary(3)]);

    expect(step(1).getAttribute("aria-current")).toBe("true");
    expect(step(2).getAttribute("aria-current")).toBeNull();
    expect(step(3).getAttribute("aria-current")).toBeNull();
  });

  it("is manual: no autoplay play/pause control", () => {
    renderSlides([summary(1), summary(2)]);

    expect(screen.queryByRole("button", { name: /pause|play/i })).toBeNull();
  });

  it("moves the selection with Home and End", () => {
    const { container } = renderSlides([summary(1), summary(2), summary(3)]);
    const root = carouselRoot(container);

    fireEvent.keyDown(root, { key: "End" });

    expect(step(3).getAttribute("aria-current")).toBe("true");
    expect(step(1).getAttribute("aria-current")).toBeNull();

    fireEvent.keyDown(root, { key: "Home" });

    expect(step(1).getAttribute("aria-current")).toBe("true");
    expect(step(3).getAttribute("aria-current")).toBeNull();
  });

  it("updates the visible counter with the active slide", () => {
    const { container } = renderSlides([summary(1), summary(2), summary(3)]);
    const counter = container.querySelector('[data-slot="carousel-counter"]');

    expect(counter?.getAttribute("aria-hidden")).toBe("true");
    expect(text(counter)).toBe("01 / 03");

    fireEvent.keyDown(carouselRoot(container), { key: "End" });

    expect(text(counter)).toBe("03 / 03");
  });

  it("inerts and hides every slide except the active one", () => {
    const { container } = renderSlides([summary(1), summary(2), summary(3)]);
    const slides = slideElements(container);

    expect(slides.map(isInert)).toEqual([false, true, true]);
    expect(slides.map(isAriaHidden)).toEqual([false, true, true]);

    fireEvent.keyDown(carouselRoot(container), { key: "End" });

    expect(slides.map(isInert)).toEqual([true, true, false]);
    expect(slides.map(isAriaHidden)).toEqual([true, true, false]);
  });

  it("announces the active object in a polite status region", () => {
    const { container } = renderSlides([summary(1), summary(2), summary(3)]);
    const status = screen.getByRole("status");

    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.textContent).toContain("Object 1 of 3");
    expect(status.textContent).toContain("Product 1");

    fireEvent.keyDown(carouselRoot(container), { key: "End" });

    expect(status.textContent).toContain("Object 3 of 3");
    expect(status.textContent).toContain("Product 3");
  });

  it("gives every control at least a 44px touch target", () => {
    const { container } = renderSlides([summary(1), summary(2), summary(3)]);
    const controls = Array.from(container.querySelectorAll("button"));

    expect(controls.length).toBeGreaterThan(0);

    for (const control of controls) {
      const { height, width } = touchTarget(control);

      expect(
        height,
        `${control.getAttribute("aria-label")} height ${height}px`,
      ).toBeGreaterThanOrEqual(44);
      expect(
        width,
        `${control.getAttribute("aria-label")} width ${width}px`,
      ).toBeGreaterThanOrEqual(44);
    }
  });

  it("labels the previous and next arrows", () => {
    renderSlides([summary(1), summary(2)]);

    expect(
      screen.getByRole("button", { name: "Previous object" }),
    ).toBeDefined();
    expect(screen.getByRole("button", { name: "Next object" })).toBeDefined();
  });

  it("paints the specimen plate from the specimen token, never a raw hex", () => {
    const { container } = renderSlides([summary(1)]);
    const plate = container.querySelector('[data-slot="specimen"]');

    expect(plate?.className).toContain("bg-specimen");
    expect(plate?.className).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });

  it("draws the slide focus ring inside the clipped stage", () => {
    // The ring is the only focus indicator on the full-bleed slide link, and
    // the stage, CarouselContent, and item all clip at that same border box.
    const { container } = renderSlides([summary(1)]);
    const link = container.querySelector("a");

    expect(link?.className).toContain("focus-visible:ring-inset");
  });

  it("paints spec labels with a muted text token, not low-opacity ink", () => {
    // "Category / Price / Rating" is real content at 8-8.5px: it needs 4.5:1
    // in both themes, so it cannot ride on a low-opacity foreground.
    const { container } = renderSlides([summary(1)]);
    const labels = Array.from(container.querySelectorAll("dl dt"));

    expect(labels).toHaveLength(3);

    for (const label of labels) {
      expect(label.className).toContain("text-muted-foreground");
      expect(label.className).not.toMatch(/text-foreground\/\d+/);
    }
  });

  it("renders the placeholder instead of an image when the url is empty", () => {
    const { container } = renderSlides([summary(1, { image: "" })]);

    expect(screen.getByText("No product image available")).toBeDefined();
    expect(container.querySelectorAll("img")).toHaveLength(0);
  });
});

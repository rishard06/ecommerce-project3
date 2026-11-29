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

/** The manual carousel root; owns Home/End handling. */
function carouselRoot(container: HTMLElement) {
  const root = container.querySelector<HTMLElement>('[data-slot="carousel"]');
  if (!root) throw new Error("carousel root not rendered");
  return root;
}

function step(number: number) {
  return screen.getByRole("button", {
    name: new RegExp(`^Show slide ${number}:`),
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
  it("links every slide to its product detail page", () => {
    renderSlides([summary(1), summary(2)]);

    expect(
      screen.getByRole("link", { name: "View Product 1" }).getAttribute("href"),
    ).toBe("/products/product-1");
    expect(
      screen.getByRole("link", { name: "View Product 2" }).getAttribute("href"),
    ).toBe("/products/product-2");
  });

  it("marks only the active step with aria-current", () => {
    renderSlides([summary(1), summary(2), summary(3)]);

    expect(step(1).getAttribute("aria-current")).toBe("true");
    expect(step(2).getAttribute("aria-current")).toBeNull();
    expect(step(3).getAttribute("aria-current")).toBeNull();
  });

  it("is manual: no autoplay play/pause control", () => {
    renderSlides([summary(1), summary(2)]);

    expect(
      screen.queryByRole("button", { name: /pause|play/i }),
    ).toBeNull();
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

    expect(counter?.textContent?.replace(/\s+/g, " ").trim()).toBe("01 / 03");

    fireEvent.keyDown(carouselRoot(container), { key: "End" });

    expect(counter?.textContent?.replace(/\s+/g, " ").trim()).toBe("03 / 03");
  });

  it("inerts every slide except the active one", () => {
    const { container } = renderSlides([summary(1), summary(2), summary(3)]);

    expect(slideElements(container).map(isInert)).toEqual([false, true, true]);

    fireEvent.keyDown(carouselRoot(container), { key: "End" });

    expect(slideElements(container).map(isInert)).toEqual([true, true, false]);
  });

  it("announces the active slide in a polite status region", () => {
    const { container } = renderSlides([summary(1), summary(2), summary(3)]);
    const status = screen.getByRole("status");

    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.textContent).toContain("Slide 1 of 3");
    expect(status.textContent).toContain("Product 1");

    fireEvent.keyDown(carouselRoot(container), { key: "End" });

    expect(status.textContent).toContain("Slide 3 of 3");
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

  it("renders the placeholder instead of an image when the url is empty", () => {
    const { container } = renderSlides([summary(1, { image: "" })]);

    expect(screen.getByText("No product image available")).toBeDefined();
    expect(container.querySelectorAll("img")).toHaveLength(0);
  });
});

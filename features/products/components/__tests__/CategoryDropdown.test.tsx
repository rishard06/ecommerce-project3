// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

/**
 * Catalogue picker rendered output: the trigger names the active category,
 * and every menu item keeps the server-navigation href contract. Opening uses
 * Radix pointer events, so jsdom gets the browser APIs Popper expects.
 */

class ResizeObserverStub implements ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

vi.stubGlobal("ResizeObserver", ResizeObserverStub);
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

beforeAll(() => {
  Element.prototype.scrollIntoView ??= vi.fn();
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.setPointerCapture ??= () => {};
  Element.prototype.releasePointerCapture ??= () => {};
});

afterEach(cleanup);

import { CategoryDropdown } from "../CategoryDropdown";

const categories = [
  { slug: "office", name: "Office" },
  { slug: "textiles", name: "Textiles" },
];

function openMenu() {
  const trigger = screen.getByRole("button", { name: /catalogue|office/i });
  fireEvent.pointerDown(trigger, {
    button: 0,
    ctrlKey: false,
    pointerType: "mouse",
  });
  return trigger;
}

describe("CategoryDropdown", () => {
  it("labels the trigger with the current category or Catalogue", () => {
    const { rerender } = render(
      <CategoryDropdown categories={categories} currentCategory="office" />,
    );

    const trigger = screen.getByRole("button", { name: /office/i });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger.className).toContain("min-h-11");

    rerender(<CategoryDropdown categories={categories} />);
    expect(screen.getByRole("button", { name: /catalogue/i })).toBeDefined();
  });

  it("marks the active category and keeps the skip=0 href contract", () => {
    render(<CategoryDropdown categories={categories} currentCategory="office" />);

    openMenu();

    const active = screen.getByRole("menuitem", { name: "Office" });
    expect(active.getAttribute("href")).toBe(
      "/products?category=office&skip=0",
    );
    expect(active.getAttribute("aria-current")).toBe("page");
    expect(active.className).toContain("bg-action");

    expect(screen.getByRole("menuitem", { name: "All" }).getAttribute("href")).toBe(
      "/products?skip=0",
    );
    expect(
      screen.getByRole("menuitem", { name: "Textiles" }).getAttribute("href"),
    ).toBe("/products?category=textiles&skip=0");
  });

  it("keeps view=list on every item", () => {
    render(
      <CategoryDropdown
        categories={categories}
        currentCategory="office"
        currentView="list"
      />,
    );

    openMenu();

    expect(screen.getByRole("menuitem", { name: "All" }).getAttribute("href")).toBe(
      "/products?skip=0&view=list",
    );
    expect(
      screen.getByRole("menuitem", { name: "Office" }).getAttribute("href"),
    ).toBe("/products?category=office&skip=0&view=list");
    expect(
      screen.getByRole("menuitem", { name: "Textiles" }).getAttribute("href"),
    ).toBe("/products?category=textiles&skip=0&view=list");
  });

  it("stays non-modal so the sticky header keeps working while open", () => {
    render(<CategoryDropdown categories={categories} />);

    openMenu();

    // Radix modal menus scroll-lock the body (overflow hidden + no pointer
    // events), which breaks position: sticky and shifts the whole page.
    // The catalogue picker must never do that to the atelier chrome.
    expect(document.body.style.pointerEvents).not.toBe("none");
    expect(document.body.style.overflow).not.toBe("hidden");
  });
});

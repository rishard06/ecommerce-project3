// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * V1 filter-rail rendered output. The rail is a horizontal, snapping track of
 * 48px chips; the active chip is the single lime fill in the region and every
 * chip keeps the server-navigation href.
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

import { CategorySidebar } from "../CategorySidebar";

afterEach(cleanup);

describe("CategorySidebar snapshot", () => {
  it("matches the filter rail output", () => {
    const { container, getByRole } = render(
      <CategorySidebar
        categories={[
          { slug: "office", name: "Office" },
          { slug: "textiles", name: "Textiles" },
        ]}
        currentCategory="office"
      />,
    );

    const active = getByRole("link", { name: "Office" });
    expect(active.getAttribute("aria-current")).toBe("page");
    expect(active.className).toContain("catalogue-chip");
    expect(getByRole("link", { name: "All" }).getAttribute("href")).toBe(
      "/products?skip=0",
    );

    expect(container.innerHTML).toMatchSnapshot();
  });
});

describe("CategorySidebar list view", () => {
  const categories = [
    { slug: "office", name: "Office" },
    { slug: "textiles", name: "Textiles" },
  ];

  it("appends view=list to the All and category chips", () => {
    const { getByRole } = render(
      <CategorySidebar
        categories={categories}
        currentCategory="office"
        currentView="list"
      />,
    );

    expect(getByRole("link", { name: "All" }).getAttribute("href")).toBe(
      "/products?skip=0&view=list",
    );
    expect(getByRole("link", { name: "Office" }).getAttribute("href")).toBe(
      "/products?category=office&skip=0&view=list",
    );
    expect(getByRole("link", { name: "Textiles" }).getAttribute("href")).toBe(
      "/products?category=textiles&skip=0&view=list",
    );
  });

  it("keeps today's exact hrefs when no view is passed", () => {
    const { getByRole } = render(
      <CategorySidebar categories={categories} currentCategory="office" />,
    );

    expect(getByRole("link", { name: "All" }).getAttribute("href")).toBe(
      "/products?skip=0",
    );
    expect(getByRole("link", { name: "Office" }).getAttribute("href")).toBe(
      "/products?category=office&skip=0",
    );
    expect(getByRole("link", { name: "Textiles" }).getAttribute("href")).toBe(
      "/products?category=textiles&skip=0",
    );
  });
});

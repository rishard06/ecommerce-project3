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

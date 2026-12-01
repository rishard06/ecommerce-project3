// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SortControl } from "../SortControl";

afterEach(cleanup);

describe("SortControl", () => {
  it("renders the five sort options in a labelled group", () => {
    render(<SortControl />);

    const group = screen.getByRole("navigation", { name: "Sort products" });
    const links = within(group).getAllByRole("link");

    expect(links.map((link) => link.textContent)).toEqual([
      "Featured",
      "Newest",
      "Top rated",
      "Price: low to high",
      "Price: high to low",
    ]);
  });

  it("links each option to buildSortHref output, preserving category and q", () => {
    render(<SortControl currentCategory="ceramics" currentQuery="bowl" />);

    const link = screen.getByRole("link", { name: "Price: low to high" });
    expect(link.getAttribute("href")).toBe(
      "/products?category=ceramics&q=bowl&sort=price-asc&skip=0",
    );
  });

  it("never emits a cursor param", () => {
    render(<SortControl currentCategory="ceramics" currentSort="price-desc" />);

    for (const link of screen.getAllByRole("link")) {
      expect(link.getAttribute("href")).not.toContain("cursor");
    }
  });

  it("marks the current sort as selected, defaulting to Featured", () => {
    const { unmount } = render(<SortControl />);
    expect(screen.getByRole("link", { name: "Featured" }).getAttribute("aria-current")).toBe(
      "true",
    );
    expect(screen.getByRole("link", { name: "Newest" }).getAttribute("aria-current")).toBeNull();
    unmount();

    render(<SortControl currentSort="rating" />);
    expect(screen.getByRole("link", { name: "Top rated" }).getAttribute("aria-current")).toBe(
      "true",
    );
    expect(screen.getByRole("link", { name: "Featured" }).getAttribute("aria-current")).toBeNull();
  });

  it("keeps every option at a 44px touch target", () => {
    render(<SortControl />);

    for (const link of screen.getAllByRole("link")) {
      expect(link.className).toContain("min-h-11");
    }
  });
});

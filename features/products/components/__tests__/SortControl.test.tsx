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

  it("caps the row to the toolbar so no option overflows on narrow screens", () => {
    render(<SortControl />);

    const group = screen.getByRole("navigation", { name: "Sort products" });
    // Without the cap the nav keeps its max-content width and the 5 chips run
    // off the left edge at 320/390 (unreachable, no scroll container).
    expect(group.className).toContain("min-w-0");
    expect(group.className).toContain("max-w-full");
    expect(within(group).getByRole("list").className).toContain("flex-wrap");
  });

  it("restyles options to the mockup select pill, lime only on the active option", () => {
    render(<SortControl currentSort="newest" />);

    const idle = screen.getByRole("link", { name: "Featured" });
    expect(idle.className).toContain("rounded-full");
    expect(idle.className).toContain("bg-panel");
    expect(idle.className).not.toContain("bg-action");

    const active = screen.getByRole("link", { name: "Newest" });
    expect(active.className).toContain("bg-action");
    expect(active.className).toContain("text-action-foreground");
  });

  it("keeps the identical hrefs and active state with the restyle", () => {
    render(<SortControl currentCategory="ceramics" currentQuery="bowl" currentSort="rating" />);

    expect(screen.getByRole("link", { name: "Featured" }).getAttribute("href")).toBe(
      "/products?category=ceramics&q=bowl&skip=0",
    );
    expect(screen.getByRole("link", { name: "Newest" }).getAttribute("href")).toBe(
      "/products?category=ceramics&q=bowl&sort=newest&skip=0",
    );
    expect(screen.getByRole("link", { name: "Top rated" }).getAttribute("aria-current")).toBe(
      "true",
    );
  });

  it("preserves view=list on every option and resets skip", () => {
    render(
      <SortControl currentCategory="ceramics" currentQuery="bowl" currentView="list" />,
    );

    expect(screen.getByRole("link", { name: "Featured" }).getAttribute("href")).toBe(
      "/products?category=ceramics&q=bowl&view=list&skip=0",
    );
    expect(screen.getByRole("link", { name: "Price: low to high" }).getAttribute("href")).toBe(
      "/products?category=ceramics&q=bowl&sort=price-asc&view=list&skip=0",
    );
  });

  it("omits view for the grid default", () => {
    render(<SortControl currentView="grid" />);

    for (const link of screen.getAllByRole("link")) {
      expect(link.getAttribute("href")).not.toContain("view");
    }
  });
});

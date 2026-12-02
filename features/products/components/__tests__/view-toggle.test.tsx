// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ViewToggle } from "../view-toggle";

afterEach(cleanup);

describe("ViewToggle", () => {
  it("renders grid and list links in a labelled group", () => {
    render(<ViewToggle view="grid" baseParams={{}} />);

    const group = screen.getByRole("navigation", { name: "Product layout" });
    const links = within(group).getAllByRole("link");

    expect(links.map((link) => link.textContent)).toEqual(["Grid", "List"]);
  });

  it("marks the active layout with aria-pressed", () => {
    const { unmount } = render(<ViewToggle view="grid" baseParams={{}} />);
    expect(screen.getByRole("link", { name: "Grid" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("link", { name: "List" }).getAttribute("aria-pressed")).toBe("false");
    unmount();

    render(<ViewToggle view="list" baseParams={{}} />);
    expect(screen.getByRole("link", { name: "List" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("link", { name: "Grid" }).getAttribute("aria-pressed")).toBe("false");
  });

  it("grid link omits view and preserves category, q, and sort with skip reset", () => {
    render(
      <ViewToggle
        view="list"
        baseParams={{ category: "ceramics", q: "bowl", sort: "price-asc" }}
      />,
    );

    expect(screen.getByRole("link", { name: "Grid" }).getAttribute("href")).toBe(
      "/products?category=ceramics&q=bowl&sort=price-asc&skip=0",
    );
  });

  it("list link writes view=list and preserves category, q, and sort with skip reset", () => {
    render(
      <ViewToggle
        view="grid"
        baseParams={{ category: "ceramics", q: "bowl", sort: "price-asc" }}
      />,
    );

    expect(screen.getByRole("link", { name: "List" }).getAttribute("href")).toBe(
      "/products?category=ceramics&q=bowl&sort=price-asc&view=list&skip=0",
    );
  });

  it("omits sort for the relevance default", () => {
    render(<ViewToggle view="grid" baseParams={{ sort: "relevance" }} />);

    expect(screen.getByRole("link", { name: "List" }).getAttribute("href")).toBe(
      "/products?view=list&skip=0",
    );
    expect(screen.getByRole("link", { name: "Grid" }).getAttribute("href")).toBe(
      "/products?skip=0",
    );
  });

  it("never emits a cursor param", () => {
    render(<ViewToggle view="list" baseParams={{ category: "ceramics", sort: "price-desc" }} />);

    for (const link of screen.getAllByRole("link")) {
      expect(link.getAttribute("href")).not.toContain("cursor");
    }
  });

  it("falls back to grid for an unknown view value", () => {
    render(<ViewToggle view={"bogus" as "grid"} baseParams={{ category: "ceramics" }} />);

    expect(screen.getByRole("link", { name: "Grid" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("link", { name: "List" }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("link", { name: "Grid" }).getAttribute("href")).toBe(
      "/products?category=ceramics&skip=0",
    );
  });

  it("keeps both options at a 44px touch target", () => {
    render(<ViewToggle view="grid" baseParams={{}} />);

    for (const link of screen.getAllByRole("link")) {
      expect(link.className).toContain("min-h-11");
    }
  });
});

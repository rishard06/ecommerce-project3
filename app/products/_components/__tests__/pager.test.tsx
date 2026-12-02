// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { EmptyState } from "../empty-state";
import { Pager } from "../pager";

afterEach(cleanup);

function progressWidth(container: HTMLElement) {
  return container.querySelector<HTMLElement>("[data-pager-progress] > span")?.style.width ?? null;
}

describe("Pager", () => {
  it("shows the real page number and total pages", () => {
    render(<Pager total={45} skip={20} limit={20} baseParams={{}} />);

    expect(screen.getByText("Page 2 of 3")).toBeTruthy();
  });

  it("never renders NaN or Infinity pages for a non-positive limit", () => {
    render(<Pager total={45} skip={0} limit={0} baseParams={{}} />);

    expect(screen.getByText("Page 1 of 45")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
  });

  it("reports a single page when the catalogue is empty", () => {
    render(<Pager total={0} skip={0} limit={20} baseParams={{}} />);

    expect(screen.getByText("Page 1 of 1")).toBeTruthy();
  });

  it("derives progress from the real total and loaded count", () => {
    const { container } = render(
      <Pager total={100} skip={20} limit={20} shown={20} baseParams={{}} />,
    );

    expect(progressWidth(container)).toBe("40%");
  });

  it("caps progress at 100% and hides the bar when total is zero", () => {
    const { container, unmount } = render(
      <Pager total={10} skip={0} limit={20} shown={10} baseParams={{}} />,
    );
    expect(progressWidth(container)).toBe("100%");
    unmount();

    const empty = render(<Pager total={0} skip={0} limit={20} baseParams={{}} />);
    expect(empty.container.querySelector("[data-pager-progress]")).toBeNull();
  });

  it("disables Previous on the first page and Next on the last", () => {
    render(<Pager total={20} skip={0} limit={20} baseParams={{}} />);

    expect(screen.queryByRole("link", { name: /previous/i })).toBeNull();
    expect(screen.getByText("Previous").closest("[aria-disabled]")?.getAttribute("aria-disabled")).toBe(
      "true",
    );
    expect(screen.queryByRole("link", { name: /next/i })).toBeNull();
  });

  it("links Previous and Next to skip offsets, preserving params and never a cursor on Previous", () => {
    render(
      <Pager
        total={100}
        skip={40}
        limit={20}
        nextCursor="cursor-token"
        baseParams={{ category: "ceramics", q: "bowl", sort: "price-asc", view: "list" }}
      />,
    );

    const previous = screen.getByRole("link", { name: /previous/i });
    expect(previous.getAttribute("href")).toBe(
      "/products?category=ceramics&q=bowl&sort=price-asc&view=list&skip=20",
    );

    const next = screen.getByRole("link", { name: /next/i });
    expect(next.getAttribute("href")).toBe(
      "/products?category=ceramics&q=bowl&sort=price-asc&view=list&skip=60&cursor=cursor-token",
    );
  });

  it("omits the cursor on Next when the caller supplies none", () => {
    render(<Pager total={100} skip={0} limit={20} baseParams={{ sort: "price-asc" }} />);

    expect(screen.getByRole("link", { name: /next/i }).getAttribute("href")).toBe(
      "/products?sort=price-asc&skip=20",
    );
  });

  it("renders as a labelled pagination nav with 48px controls", () => {
    render(<Pager total={100} skip={20} limit={20} baseParams={{}} />);

    const nav = screen.getByRole("navigation", { name: "Pagination" });
    for (const link of within(nav).getAllByRole("link")) {
      expect(link.className).toContain("min-h-12");
    }
  });
});

describe("EmptyState", () => {
  it("shows category copy with a reset link to /products", () => {
    render(<EmptyState kind="category" />);

    expect(screen.getByText("No products in this category yet.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "View all products" }).getAttribute("href")).toBe(
      "/products",
    );
  });

  it("shows search copy with the query and a reset link to /products", () => {
    render(<EmptyState kind="search" query="bowl" />);

    expect(screen.getByText("No products found for “bowl”.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "View all products" }).getAttribute("href")).toBe(
      "/products",
    );
  });

  it("keeps the list view on the reset link in list mode", () => {
    render(<EmptyState kind="category" currentView="list" />);

    expect(screen.getByRole("link", { name: "View all products" }).getAttribute("href")).toBe(
      "/products?view=list",
    );
  });

  it("does not render a heading of level 1", () => {
    render(<EmptyState kind="search" query="bowl" />);

    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  });
});

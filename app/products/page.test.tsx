// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/lib/auth-client", () => ({
  useSession: () => ({ data: null, isPending: false }),
}));

/**
 * Task 10 guard: cursor links are emitted only when
 * `PRODUCTS_CURSOR_PAGINATION=1`. With the flag off every href is exactly the
 * old `skip` href, and legacy `skip` URLs keep working with the flag on.
 */

const mocks = vi.hoisted(() => ({
  getCategories: vi.fn(),
  getProducts: vi.fn(),
  getFeatureProducts: vi.fn(),
}));

vi.mock("@/lib/products", () => ({
  getCategories: mocks.getCategories,
  getProducts: mocks.getProducts,
  getFeatureProducts: mocks.getFeatureProducts,
}));

vi.mock("@/features/products/components/ProductCard", () => ({
  default: ({
    slug,
    isPopular,
    emphasis,
    index,
    layout,
  }: {
    slug: string;
    isPopular?: boolean;
    emphasis?: string;
    index?: number;
    layout?: string;
  }) => (
    <a
      href={`/products/${slug}`}
      data-testid={`card-${slug}`}
      data-emphasis={emphasis}
      data-index={index}
      data-layout={layout}
    >
      {isPopular ? `${slug} (popular)` : slug}
    </a>
  ),
}));

vi.mock("@/features/products/components/CategoryDropdown", () => ({
  CategoryDropdown: ({
    currentCategory,
    currentView,
  }: {
    currentCategory?: string;
    currentView?: "list";
  }) => (
    <aside
      data-testid="category-dropdown"
      data-category={currentCategory}
      data-view={currentView}
    />
  ),
}));

import ProductsPage from "./page";
import { decodeCursor, encodeCursor } from "@/features/products/search";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

const TOTAL = 42;
const PAGE = ["desk-21", "desk-22"];
const FEATURED = ["featured-1", "featured-2", "featured-3", "featured-4"];

function productSummary(slug: string) {
  return {
    slug,
    title: slug,
    description: `${slug} description`,
    priceCents: 1999,
    image: "",
    rating: 4,
    categorySlug: "office",
    categoryName: "Office",
    defaultVariantId: `variant-${slug}`,
    isPopular: false,
  };
}

async function renderPage(params: Record<string, string> = {}) {
  const ui = await ProductsPage({ searchParams: Promise.resolve(params) });
  return render(ui);
}

function hrefFor(name: RegExp): string {
  const link = screen.getByRole("link", { name });
  return link.getAttribute("href") ?? "";
}

function setListing(slugs: string[], total = slugs.length) {
  mocks.getProducts.mockResolvedValue({
    products: slugs.map(productSummary),
    total,
    skip: 0,
    take: 20,
  });
}

function cardItem(slug: string): HTMLElement {
  const item = screen.getByTestId(`card-${slug}`).closest("li");
  if (!item) throw new Error(`card ${slug} is not inside a list item`);
  return item;
}

function galleryList(slug: string): HTMLElement {
  const list = screen.getByTestId(`card-${slug}`).closest("ul");
  if (!list) throw new Error(`card ${slug} is not inside the gallery list`);
  return list;
}

function fieldNoteItem(slug: string): HTMLElement | undefined {
  return within(galleryList(slug))
    .getAllByRole("listitem")
    .find((item) => item.textContent?.includes("On keeping"));
}

/** The filter bar's live results region (the page's results aria-live node). */
function resultsRegion(): HTMLElement {
  const region = Array.from(document.querySelectorAll("[aria-live]")).find(
    (node) => /Showing/i.test(node.textContent ?? ""),
  );
  if (!region) throw new Error("no results live region");
  return region as HTMLElement;
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getCategories.mockResolvedValue([{ slug: "office", name: "Office" }]);
  mocks.getProducts.mockResolvedValue({
    products: PAGE.map(productSummary),
    total: TOTAL,
    skip: 20,
    take: 20,
  });
  mocks.getFeatureProducts.mockResolvedValue(
    FEATURED.map((slug) => ({ ...productSummary(slug), isPopular: true })),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("atelier chrome", () => {
  it("mounts announcement, header, craft band and footer with no shop shell", async () => {
    const { container } = await renderPage();

    expect(screen.getByLabelText("Announcement")).toBeDefined();
    // Match the sticky atelier chrome, not any <header>: the masthead header
    // inside <main> matches querySelector("header") and even role="banner",
    // and the footer repeats the brand link.
    const atelierHeader = container.querySelector("header.sticky");
    expect(atelierHeader).not.toBeNull();
    expect(
      atelierHeader?.querySelector('a[aria-label="tended. home"]'),
    ).not.toBeNull();
    expect(
      screen.getByRole("heading", { name: /made to be kept/i }),
    ).toBeDefined();
    expect(screen.getByRole("navigation", { name: "Footer" })).toBeDefined();

    // Shop-shell tells: the old announcement dismiss control and social links.
    expect(screen.queryByLabelText("Dismiss announcement")).toBeNull();
    expect(screen.queryByRole("link", { name: /facebook/i })).toBeNull();
    expect(screen.queryByText(/drop 04/i)).toBeNull();
  });

  it("keeps exactly one h1 and one results live region", async () => {
    const { container } = await renderPage({ skip: "20" });

    expect(container.querySelectorAll("h1")).toHaveLength(1);
    const resultsRegions = Array.from(
      container.querySelectorAll("[aria-live]"),
    ).filter((node) => /Showing/i.test(node.textContent ?? ""));
    expect(resultsRegions).toHaveLength(1);
    expect(resultsRegion().textContent).toMatch(/21–22 of 42/);
  });

  it("passes the list view into the catalogue picker (R6)", async () => {
    await renderPage({ view: "list", category: "office" });

    const picker = screen.getByTestId("category-dropdown");
    expect(picker.getAttribute("data-view")).toBe("list");
    expect(picker.getAttribute("data-category")).toBe("office");
  });

  it("leaves the catalogue picker view-less in grid mode", async () => {
    await renderPage();

    const picker = screen.getByTestId("category-dropdown");
    expect(picker.getAttribute("data-view")).toBeNull();
  });
});

describe("cursor pagination flag off (default)", () => {
  it("keeps emitting the legacy skip href", async () => {
    await renderPage({ skip: "20" });

    expect(hrefFor(/^next$/i)).toBe("/products?skip=40");
    expect(hrefFor(/^previous$/i)).toBe("/products?skip=0");
    expect(mocks.getProducts).toHaveBeenCalledWith(undefined, 20, 20, {
      q: undefined,
      sort: undefined,
      cursor: undefined,
    });
  });

  it("ignores a cursor param entirely", async () => {
    await renderPage({ skip: "20", cursor: encodeCursor("desk-20") });

    expect(hrefFor(/^next$/i)).toBe("/products?skip=40");
    expect(mocks.getProducts.mock.calls[0]?.[3]?.cursor).toBeUndefined();
  });
});

describe("cursor pagination flag on", () => {
  it("adds a cursor to the next href while keeping skip as fallback/display", async () => {
    vi.stubEnv("PRODUCTS_CURSOR_PAGINATION", "1");

    await renderPage({ skip: "20" });

    const href = hrefFor(/^next$/i);
    const query = new URL(href, "http://localhost").searchParams;
    expect(query.get("skip")).toBe("40");
    expect(decodeCursor(query.get("cursor") ?? undefined)).toBe("desk-22");
    expect(hrefFor(/^previous$/i)).toBe("/products?skip=0");
  });

  it("loads a cursor URL and keeps the page position from skip", async () => {
    vi.stubEnv("PRODUCTS_CURSOR_PAGINATION", "1");
    const cursor = encodeCursor("desk-20");

    await renderPage({ skip: "20", cursor });

    expect(mocks.getProducts).toHaveBeenCalledWith(undefined, 20, 20, {
      q: undefined,
      sort: undefined,
      cursor,
    });
    expect(screen.getByText(/page 2/i)).toBeDefined();
    expect(screen.getByText(/21–22 of 42/)).toBeDefined();
  });

  it("does not compose a cursor with the price-sorted path", async () => {
    vi.stubEnv("PRODUCTS_CURSOR_PAGINATION", "1");

    await renderPage({ skip: "20", sort: "price-asc" });

    const href = hrefFor(/^next$/i);
    expect(href).not.toContain("cursor=");
    expect(href).toBe("/products?sort=price-asc&skip=40");
    expect(mocks.getProducts.mock.calls[0]?.[3]?.cursor).toBeUndefined();
  });

  it("drops an invalid cursor back to skip paging, then self-heals", async () => {
    vi.stubEnv("PRODUCTS_CURSOR_PAGINATION", "1");

    await renderPage({ skip: "20", cursor: "20" });

    expect(mocks.getProducts.mock.calls[0]?.[3]?.cursor).toBeUndefined();

    const query = new URL(hrefFor(/^next$/i), "http://localhost").searchParams;
    expect(query.get("skip")).toBe("40");
    expect(decodeCursor(query.get("cursor") ?? undefined)).toBe("desk-22");
  });
});

describe("existing skip URLs", () => {
  it("still render page 2 with the category filter", async () => {
    vi.stubEnv("PRODUCTS_CURSOR_PAGINATION", "1");

    await renderPage({ category: "office", skip: "20" });

    expect(mocks.getProducts).toHaveBeenCalledWith("office", 20, 20, {
      q: undefined,
      sort: undefined,
      cursor: undefined,
    });
    expect(screen.getByRole("heading", { name: /office/i })).toBeDefined();
  });

  it("never emits NaN hrefs for a malformed skip", async () => {
    await renderPage({ skip: "abc" });

    expect(hrefFor(/^next$/i)).toBe("/products?skip=20");
    expect(screen.getByText(/page 1/i)).toBeDefined();
  });
});

describe("featured row", () => {
  const rowHeading = () => screen.queryByRole("heading", { name: /you may also like/i });

  it("shows top-rated picks above the grid on the unfiltered view", async () => {
    await renderPage();

    expect(rowHeading()).not.toBeNull();
    expect(mocks.getFeatureProducts).toHaveBeenCalledWith(8);
    // The card keeps the Popular badge flag and links to the detail page.
    expect(
      screen.getByRole("link", { name: "featured-1 (popular)" }).getAttribute("href"),
    ).toBe("/products/featured-1");
    // The full grid still renders below the row.
    expect(screen.getByRole("link", { name: "desk-21" })).toBeDefined();
  });

  it("hides the row for a search query and skips the featured query", async () => {
    await renderPage({ q: "desk" });

    expect(rowHeading()).toBeNull();
    expect(mocks.getFeatureProducts).not.toHaveBeenCalled();
  });

  it("hides the row for a category filter", async () => {
    await renderPage({ category: "office" });

    expect(rowHeading()).toBeNull();
    expect(mocks.getFeatureProducts).not.toHaveBeenCalled();
  });

  it("hides the row for a sort", async () => {
    await renderPage({ sort: "price-asc" });

    expect(rowHeading()).toBeNull();
    expect(mocks.getFeatureProducts).not.toHaveBeenCalled();
  });

  it("hides the row when a cursor paging hop is active", async () => {
    vi.stubEnv("PRODUCTS_CURSOR_PAGINATION", "1");

    await renderPage({ skip: "20", cursor: encodeCursor("desk-20") });

    expect(rowHeading()).toBeNull();
    expect(mocks.getFeatureProducts).not.toHaveBeenCalled();
  });

  it("stays visible when only paging (skip) changes", async () => {
    // Paging does not filter results, so page 2 is still the browse view.
    await renderPage({ skip: "20" });

    expect(rowHeading()).not.toBeNull();
    expect(mocks.getFeatureProducts).toHaveBeenCalledWith(8);
  });

  it("stays visible in list mode: view is not a filter", async () => {
    await renderPage({ view: "list" });

    expect(rowHeading()).not.toBeNull();
    expect(mocks.getFeatureProducts).toHaveBeenCalledWith(8);
  });

  it("renders nothing when the catalog has no rated products", async () => {
    mocks.getFeatureProducts.mockResolvedValue([]);

    await renderPage();

    expect(rowHeading()).toBeNull();
  });
});

describe("gallery spans (spec breakpoints)", () => {
  it("centres a single object at 8 columns from 981px and is two-up at 681px", async () => {
    setListing(["solo"]);

    await renderPage();

    expect(cardItem("solo").className).toContain("col-span-12");
    expect(cardItem("solo").className).toContain("min-[681px]:col-span-6");
    expect(cardItem("solo").className).toContain("min-[981px]:col-span-8");
    expect(cardItem("solo").className).toContain("min-[981px]:col-start-3");
  });

  it("splits two objects 6+6", async () => {
    setListing(["p1", "p2"]);

    await renderPage();

    for (const slug of ["p1", "p2"]) {
      expect(cardItem(slug).className).toContain("min-[681px]:col-span-6");
      expect(cardItem(slug).className).toContain("min-[981px]:col-span-6");
    }
  });

  it("splits three objects 6+6 at 681 and 4+4+4 at 981", async () => {
    setListing(["p1", "p2", "p3"]);

    await renderPage();

    for (const slug of ["p1", "p2", "p3"]) {
      expect(cardItem(slug).className).toContain("min-[681px]:col-span-6");
      expect(cardItem(slug).className).toContain("min-[981px]:col-span-4");
    }
  });

  it("splits four objects 6+6", async () => {
    setListing(["p1", "p2", "p3", "p4"]);

    await renderPage();

    for (const slug of ["p1", "p2", "p3", "p4"]) {
      expect(cardItem(slug).className).toContain("min-[681px]:col-span-6");
      expect(cardItem(slug).className).toContain("min-[981px]:col-span-6");
    }
  });

  it("uses hero 7 / feature 5 / standard 4 for a five-plus browse", async () => {
    setListing(["p1", "p2", "p3", "p4", "p5", "p6"]);

    await renderPage();

    expect(cardItem("p1").className).toContain("min-[681px]:col-span-12");
    expect(cardItem("p1").className).toContain("min-[981px]:col-span-7");
    expect(cardItem("p2").className).toContain("min-[681px]:col-span-6");
    expect(cardItem("p2").className).toContain("min-[981px]:col-span-5");
    expect(cardItem("p3").className).toContain("min-[981px]:col-span-4");
    expect(cardItem("p6").className).toContain("min-[981px]:col-span-4");
  });

  it("gives every card 4 columns in a sorted view, whatever the count", async () => {
    setListing(["p1", "p2", "p3"]);

    await renderPage({ sort: "newest" });

    for (const slug of ["p1", "p2", "p3"]) {
      expect(cardItem(slug).className).toContain("min-[681px]:col-span-6");
      expect(cardItem(slug).className).toContain("min-[981px]:col-span-4");
      expect(cardItem(slug).className).not.toContain("min-[981px]:col-span-7");
    }
  });
});

describe("field note", () => {
  it("sits after the sixth object on an unfiltered browse with six or more objects", async () => {
    setListing(["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8"]);

    await renderPage();

    const items = within(galleryList("p1")).getAllByRole("listitem");
    const note = fieldNoteItem("p1");

    expect(note).toBeDefined();
    // Seven cards plus the note: the note lands after cards 1-6.
    expect(items.indexOf(note as HTMLElement)).toBe(6);
    expect(note?.className).toContain("min-[681px]:col-span-6");
    expect(note?.className).toContain("min-[981px]:col-span-8");
  });

  it("renders last with a full-width span for an odd short browse (n=3)", async () => {
    setListing(["p1", "p2", "p3"]);

    await renderPage();

    const items = within(galleryList("p1")).getAllByRole("listitem");
    const note = fieldNoteItem("p1");

    expect(note).toBeDefined();
    expect(items.indexOf(note as HTMLElement)).toBe(items.length - 1);
    expect(note?.className).toContain("col-span-12");
    expect(note?.className).toContain("min-[681px]:col-span-12");
    expect(note?.className).toContain("min-[981px]:col-span-12");
  });

  it("uses a half-width 681 span for an even short browse (n=2)", async () => {
    setListing(["p1", "p2"]);

    await renderPage();

    const note = fieldNoteItem("p1");

    expect(note).toBeDefined();
    expect(note?.className).toContain("min-[681px]:col-span-6");
    expect(note?.className).toContain("min-[981px]:col-span-12");
  });

  it("uses the half-width 681 span for n=4 too", async () => {
    setListing(["p1", "p2", "p3", "p4"]);

    await renderPage();

    const note = fieldNoteItem("p1");

    expect(note).toBeDefined();
    expect(note?.className).toContain("min-[681px]:col-span-6");
    expect(note?.className).toContain("min-[981px]:col-span-12");
  });

  it("is hidden for a category filter without a sort", async () => {
    setListing(["p1", "p2"]);

    await renderPage({ category: "office" });

    expect(fieldNoteItem("p1")).toBeUndefined();
  });

  it("is hidden for a search query without a sort", async () => {
    setListing(["p1", "p2"]);

    await renderPage({ q: "desk" });

    expect(fieldNoteItem("p1")).toBeUndefined();
  });

  it("moves to a full-width final band when a sort is active", async () => {
    setListing(["p1", "p2", "p3", "p4", "p5", "p6"]);

    await renderPage({ sort: "newest" });

    const items = within(galleryList("p1")).getAllByRole("listitem");
    const note = fieldNoteItem("p1");

    expect(note).toBeDefined();
    expect(items.indexOf(note as HTMLElement)).toBe(items.length - 1);
    expect(note?.className).toContain("col-span-12");
  });

  it("keeps the full-width final band for a filtered view with a sort", async () => {
    setListing(["p1", "p2"]);

    await renderPage({ category: "office", sort: "price-asc" });

    const items = within(galleryList("p1")).getAllByRole("listitem");
    const note = fieldNoteItem("p1");

    expect(note).toBeDefined();
    expect(items.indexOf(note as HTMLElement)).toBe(items.length - 1);
    expect(note?.className).toContain("col-span-12");
  });

  it("treats ?sort=relevance as browse for the note", async () => {
    setListing(["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8"]);

    await renderPage({ sort: "relevance" });

    const items = within(galleryList("p1")).getAllByRole("listitem");
    const note = fieldNoteItem("p1");

    expect(note).toBeDefined();
    expect(items.indexOf(note as HTMLElement)).toBe(6);
  });
});

describe("view mode", () => {
  const toggle = (name: "Grid" | "List") =>
    screen.getByRole("link", { name: new RegExp(`^${name}$`, "i") });

  it("mounts the view toggle with aria-pressed on grid", async () => {
    await renderPage();

    expect(toggle("Grid").getAttribute("aria-pressed")).toBe("true");
    expect(toggle("List").getAttribute("aria-pressed")).toBe("false");
    expect(toggle("List").getAttribute("href")).toBe("/products?view=list&skip=0");
  });

  it("renders uniform full-width rows and the note band last in list mode", async () => {
    setListing(["p1", "p2"]);

    await renderPage({ view: "list" });

    expect(toggle("List").getAttribute("aria-pressed")).toBe("true");
    expect(toggle("Grid").getAttribute("aria-pressed")).toBe("false");

    for (const slug of ["p1", "p2"]) {
      expect(cardItem(slug).className).toContain("col-span-12");
      expect(cardItem(slug).className).not.toContain("min-[681px]:col-span-6");
      expect(cardItem(slug).className).not.toContain("min-[981px]:col-span-");
      // No hero/feature scale in the index view.
      expect(screen.getByTestId(`card-${slug}`).getAttribute("data-emphasis")).toBeNull();
      // Every list row gets the 681-gated horizontal treatment.
      expect(screen.getByTestId(`card-${slug}`).getAttribute("data-layout")).toBe("list");
    }

    const items = within(galleryList("p1")).getAllByRole("listitem");
    const note = fieldNoteItem("p1");
    expect(note).toBeDefined();
    expect(items.indexOf(note as HTMLElement)).toBe(items.length - 1);
    expect(note?.className).toContain("col-span-12");
  });

  it("still hides the note for a filtered list without a sort (R4)", async () => {
    setListing(["p1", "p2"]);

    await renderPage({ view: "list", category: "office" });

    expect(fieldNoteItem("p1")).toBeUndefined();
  });

  it("falls back to grid for an unknown view value", async () => {
    setListing(["p1", "p2", "p3", "p4", "p5", "p6"]);

    await renderPage({ view: "index" });

    expect(toggle("Grid").getAttribute("aria-pressed")).toBe("true");
    expect(toggle("List").getAttribute("aria-pressed")).toBe("false");
    expect(cardItem("p1").className).toContain("min-[981px]:col-span-7");
  });

  it("preserves category, q and sort in both toggle links", async () => {
    await renderPage({
      view: "list",
      category: "office",
      q: "desk",
      sort: "rating",
    });

    expect(toggle("Grid").getAttribute("href")).toBe(
      "/products?category=office&q=desk&sort=rating&skip=0",
    );
    expect(toggle("List").getAttribute("href")).toBe(
      "/products?category=office&q=desk&sort=rating&view=list&skip=0",
    );
  });
});

describe("sticky filter bar", () => {
  it("pins to the atelier header spacing token, never the old nav token", async () => {
    const { container } = await renderPage();

    const sort = screen.getByRole("navigation", { name: "Sort products" });
    const bar = sort.closest(".sticky");
    expect(bar).not.toBeNull();
    expect(bar?.className).toContain("top-atelier-head");
    expect(bar?.className).not.toContain("top-[var(--atelier-head-h)]");
    expect(bar?.className).not.toContain("var(--nav-h)");

    // The old chip rail is gone; one catalogue picker owns the menu.
    expect(
      screen.queryByRole("navigation", { name: "Filter products by category" }),
    ).toBeNull();
    expect(screen.getByTestId("category-dropdown")).toBeDefined();

    const catalogue = container.querySelector("#catalogue");
    expect(catalogue).not.toBeNull();
    // Scroll margin = sticky header + the exact filter bar height at that
    // breakpoint, so the anchored section never lands under the bar.
    expect(catalogue?.className).toContain(
      "scroll-mt-[calc(var(--atelier-head-h)+var(--atelier-filter-h))]",
    );
    expect(catalogue?.className).toContain(
      "min-[1181px]:scroll-mt-[calc(var(--atelier-head-h)+var(--atelier-filter-h-inline))]",
    );
    expect(catalogue?.className).not.toContain("var(--nav-h)");
  });
});

describe("masthead counts", () => {
  it("prints the real total and category count with two-digit padding", async () => {
    mocks.getCategories.mockResolvedValue([
      { slug: "office", name: "Office" },
      { slug: "carry", name: "Carry" },
    ]);
    setListing(["p1", "p2"], 7);

    await renderPage();

    expect(screen.getByText("objects").closest("p")?.textContent).toContain("07");
    expect(screen.getByText("categories").closest("p")?.textContent).toContain("02");
  });
});

describe("empty state", () => {
  it("offers the /products reset link", async () => {
    mocks.getProducts.mockResolvedValue({
      products: [],
      total: 0,
      skip: 0,
      take: 20,
    });

    await renderPage({ category: "office" });

    expect(screen.getByText("No products in this category yet.")).toBeDefined();
    expect(
      screen.getByRole("link", { name: "View all products" }).getAttribute("href"),
    ).toBe("/products");
  });

  it("keeps the list view on the reset link (R5)", async () => {
    mocks.getProducts.mockResolvedValue({
      products: [],
      total: 0,
      skip: 0,
      take: 20,
    });

    await renderPage({ view: "list", category: "office" });

    expect(
      screen.getByRole("link", { name: "View all products" }).getAttribute("href"),
    ).toBe("/products?view=list");
  });

  it("uses search copy with the real query", async () => {
    mocks.getProducts.mockResolvedValue({
      products: [],
      total: 0,
      skip: 0,
      take: 20,
    });

    await renderPage({ q: "clay" });

    expect(screen.getByText("No products found for “clay”.")).toBeDefined();
  });
});

describe("sort control", () => {
  it("preserves category and q, resets skip, and never adds a cursor", async () => {
    vi.stubEnv("PRODUCTS_CURSOR_PAGINATION", "1");

    await renderPage({
      category: "office",
      q: "desk",
      skip: "20",
      cursor: encodeCursor("desk-20"),
    });

    const href = screen
      .getByRole("link", { name: "Price: low to high" })
      .getAttribute("href");

    expect(href).toBe(
      "/products?category=office&q=desk&sort=price-asc&skip=0",
    );
    expect(href).not.toContain("cursor");
  });

  it("keeps view=list on sort links", async () => {
    await renderPage({
      view: "list",
      category: "office",
      q: "desk",
      sort: "rating",
    });

    expect(
      screen
        .getByRole("link", { name: "Price: low to high" })
        .getAttribute("href"),
    ).toBe("/products?category=office&q=desk&sort=price-asc&view=list&skip=0");
  });

  it("marks the active sort and defaults to Featured", async () => {
    await renderPage({ sort: "rating" });

    expect(
      screen.getByRole("link", { name: "Top rated" }).getAttribute("aria-current"),
    ).toBe("true");
    expect(
      screen.getByRole("link", { name: "Featured" }).getAttribute("aria-current"),
    ).toBeNull();
  });

  it("treats an unknown sort as absent and keeps the browse view", async () => {
    await renderPage({ sort: "bogus" });

    expect(
      screen.getByRole("link", { name: "Featured" }).getAttribute("aria-current"),
    ).toBe("true");
    expect(
      screen.queryByRole("heading", { name: /you may also like/i }),
    ).not.toBeNull();
  });

  it("renders an explicit ?sort=relevance as the browse view", async () => {
    setListing(["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8"]);

    await renderPage({ sort: "relevance" });

    // Browse layout: hero 7 / feature 5 and the note after the sixth object.
    expect(cardItem("p1").className).toContain("min-[981px]:col-span-7");
    expect(cardItem("p2").className).toContain("min-[981px]:col-span-5");
    // Only the grid hero gets the horizontal split; the rest stack.
    expect(screen.getByTestId("card-p1").getAttribute("data-layout")).toBe("horizontal");
    expect(screen.getByTestId("card-p2").getAttribute("data-layout")).toBeNull();
    const items = within(galleryList("p1")).getAllByRole("listitem");
    const note = fieldNoteItem("p1");
    expect(note).toBeDefined();
    expect(items.indexOf(note as HTMLElement)).toBe(6);
    // The featured rail is eligible on the default URL.
    expect(
      screen.getByRole("heading", { name: /you may also like/i }),
    ).not.toBeNull();
    expect(mocks.getFeatureProducts).toHaveBeenCalledWith(8);
    // Relevance never reaches the query as a sort.
    expect(mocks.getProducts).toHaveBeenCalledWith(undefined, 0, 20, {
      q: undefined,
      sort: undefined,
      cursor: undefined,
    });
    // The Featured link is the canonical default URL.
    expect(hrefFor(/^featured$/i)).toBe("/products?skip=0");
  });
});

describe("pager view preservation", () => {
  it("keeps view=list on Next and never emits a cursor without the flag", async () => {
    await renderPage({
      view: "list",
      category: "office",
      q: "desk",
      sort: "price-asc",
    });

    const next = hrefFor(/^next$/i);
    expect(next).toBe(
      "/products?category=office&q=desk&sort=price-asc&view=list&skip=20",
    );
    expect(next).not.toContain("cursor");
  });

  it("keeps view=list on Previous", async () => {
    await renderPage({ view: "list", category: "office", skip: "40" });

    expect(hrefFor(/^previous$/i)).toBe(
      "/products?category=office&view=list&skip=20",
    );
  });
});

describe("error fallback", () => {
  it("keeps the page chrome and one h1 when the listing fails", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.getProducts.mockRejectedValue(new Error("db down"));

    const { container } = await renderPage();

    expect(screen.getByLabelText("Announcement")).toBeDefined();
    expect(screen.getByRole("navigation", { name: "Footer" })).toBeDefined();
    expect(
      screen.getByRole("heading", { name: /something went wrong/i }),
    ).toBeDefined();
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    expect(
      screen.getByRole("link", { name: /try again/i }).getAttribute("href"),
    ).toBe("/products");

    consoleError.mockRestore();
  });
});

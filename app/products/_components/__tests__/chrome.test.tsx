// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useCartStore } from "@/lib/store/cart-store";
import { useFavoritesStore } from "@/lib/store/favorites-store";

import { AtelierAnnouncement } from "../announcement";
import { CraftBand } from "../craft-band";
import { AtelierFooter } from "../footer";
import { AtelierHeader } from "../header";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/lib/auth-client", () => ({
  useSession: () => ({ data: null, isPending: false }),
}));

afterEach(() => {
  cleanup();
  useFavoritesStore.setState({ items: [], serverSlugs: [] });
  useCartStore.setState({ items: [] });
});

/** Next/Image may wrap a local source in the optimizer URL during tests. */
function imagePath(image: Element | null) {
  const raw = image?.getAttribute("src") ?? "";
  return raw.startsWith("/_next/image")
    ? (new URL(raw, "http://localhost").searchParams.get("url") ?? raw)
    : raw;
}

const FAVORITE = {
  productSlug: "atelier-mug",
  variantId: "atelier-mug-v1",
  title: "Atelier mug",
  priceCents: 2400,
  image: "/products/mug.webp",
  description: "A mug.",
};

const CART_LINE = {
  variantId: "atelier-mug-v1",
  productSlug: "atelier-mug",
  title: "Atelier mug",
  priceCents: 2400,
  image: "/products/mug.webp",
  quantity: 2,
};

describe("AtelierAnnouncement", () => {
  it("renders the two real service lines and no demo copy", () => {
    render(<AtelierAnnouncement />);

    expect(screen.getByText("Free shipping on every order")).toBeInTheDocument();
    expect(screen.getByText("Carbon-neutral delivery")).toBeInTheDocument();

    expect(screen.queryByText(/drop 04/i)).toBeNull();
    expect(screen.queryByText(/42 objects/i)).toBeNull();
    expect(screen.queryByText(/seasonal churn/i)).toBeNull();
    expect(screen.queryByText(/porto/i)).toBeNull();
  });
});

describe("AtelierHeader", () => {
  it("renders only the real nav + tool hrefs", () => {
    render(<AtelierHeader />);

    expect(screen.getByRole("link", { name: "tended. home" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByRole("link", { name: "Shop" })).toHaveAttribute(
      "href",
      "/products",
    );
    expect(screen.getByRole("link", { name: "Newest" })).toHaveAttribute(
      "href",
      "/products?sort=newest&skip=0",
    );
    expect(
      screen.getByRole("link", { name: "Search the catalogue" }),
    ).toHaveAttribute("href", "/search");
    expect(screen.getByRole("link", { name: /favorites/i })).toHaveAttribute(
      "href",
      "/favorites",
    );
    expect(screen.getByRole("link", { name: /cart/i })).toHaveAttribute(
      "href",
      "/cart",
    );
  });

  it("keeps aria-current on Shop and preserves view=list on nav links", () => {
    render(<AtelierHeader currentView="list" />);

    const shop = screen.getByRole("link", { name: "Shop" });
    expect(shop).toHaveAttribute("href", "/products?view=list");
    expect(shop).toHaveAttribute("aria-current", "page");

    expect(screen.getByRole("link", { name: "Newest" })).toHaveAttribute(
      "href",
      "/products?view=list&sort=newest&skip=0",
    );
  });

  it("is fixed-height and never wraps; the nav row scrolls instead (R1)", () => {
    const { container } = render(<AtelierHeader />);

    const header = container.querySelector("header");
    expect(header).not.toBeNull();
    expect(header?.className).toContain("h-[var(--atelier-head-h)]");
    expect(header?.className).toContain("sticky");
    expect(header?.className).toContain("top-0");

    // Below md the whole row is the scroll container and the nav keeps its
    // full width (flex-none); from md up nothing changes.
    const row = header?.firstElementChild;
    expect(row?.className).toContain("max-md:overflow-x-auto");
    expect(row?.className).toContain("max-md:no-scrollbar");

    const nav = screen.getByRole("navigation", { name: "Primary" });
    expect(nav.className).toContain("overflow-x-auto");
    expect(nav.className).toContain("max-md:flex-none");
    expect(nav.className).not.toContain("flex-wrap");

    const list = nav.querySelector("ul");
    expect(list?.className).toContain("flex-nowrap");

    // 44px targets on every control.
    expect(screen.getByRole("link", { name: "Shop" }).className).toContain(
      "min-h-11",
    );
    expect(
      screen.getByRole("link", { name: "Search the catalogue" }).className,
    ).toContain("size-11");
    expect(screen.getByRole("button", { name: "Sign in" }).className).toContain(
      "size-11",
    );
    expect(screen.getByRole("link", { name: /favorites/i }).className).toContain(
      "size-11",
    );
    // Icon-only at <=420px, so width needs its own 44px floor.
    expect(screen.getByRole("link", { name: /cart/i }).className).toContain(
      "min-w-11",
    );
  });

  it("renders live favourite and bag counts from the stores", () => {
    useFavoritesStore.setState({ items: [FAVORITE] });
    useCartStore.setState({ items: [CART_LINE] });

    render(<AtelierHeader />);

    expect(
      screen.getByRole("link", { name: "Favorites, 1 saved" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Cart, 2 items" }),
    ).toBeInTheDocument();
  });

  it("mounts the shared search form and account control (FR1 parity)", () => {
    render(<AtelierHeader />);

    const search = screen.getByRole("search");
    expect(search).toHaveAttribute("aria-label", "Product search");
    expect(
      within(search).getByRole("searchbox", { name: "Search products" }),
    ).toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
  });

  it("shows the input bar only at md and keeps /search reachable on phones", () => {
    render(<AtelierHeader />);

    // The wrapper (not the form semantics) carries the breakpoint: hidden
    // below md so the primary nav keeps its width, block from md up.
    const wrapper = screen.getByRole("search").parentElement;
    expect(wrapper?.className).toContain("hidden");
    expect(wrapper?.className).toContain("md:block");

    // The input itself is not hidden — md:block reveals the mounted form.
    expect(
      within(screen.getByRole("search")).getByRole("searchbox", {
        name: "Search products",
      }).className,
    ).not.toContain("hidden");

    // Phones keep a search path through the always-mounted icon link.
    expect(
      screen.getByRole("link", { name: "Search the catalogue" }),
    ).toHaveAttribute("href", "/search");
  });

  it("renders no demo-only nav items or copy", () => {
    render(<AtelierHeader />);

    for (const demo of [/drop 04/i, /journal/i, /repairs/i, /porto/i]) {
      expect(screen.queryByText(demo)).toBeNull();
    }
    expect(screen.queryByRole("link", { name: /craft/i })).toBeNull();
  });
});

describe("CraftBand", () => {
  it("renders brand copy, the real asset and the catalogue CTA only", () => {
    const { container } = render(<CraftBand />);

    expect(
      screen.getByRole("heading", { name: /made to be kept/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Our craft")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /browse the collection/i }),
    ).toHaveAttribute("href", "#catalogue");

    const image = container.querySelector("img");
    expect(image).not.toBeNull();
    expect(imagePath(image)).toBe("/landing/craft.webp");
    expect(image?.getAttribute("alt")).toBe("");

    // No unbacked stats or claims from the mockup.
    expect(screen.queryByText(/10 yr/i)).toBeNull();
    expect(screen.queryByText(/100%/i)).toBeNull();
    expect(screen.queryByText(/repair/i)).toBeNull();
    expect(screen.queryByText(/porto/i)).toBeNull();
  });
});

describe("AtelierFooter", () => {
  it("links only to real routes", () => {
    render(<AtelierFooter />);

    const nav = screen.getByRole("navigation", { name: "Footer" });
    const links = within(nav)
      .getAllByRole("link")
      .map((link) => [link.textContent, link.getAttribute("href")]);

    expect(links).toEqual([
      ["Shop", "/products"],
      ["Shipping", "/shipping"],
      ["Contact", "/contact"],
      ["Returns", "/returns"],
      ["FAQ", "/faq"],
      ["Terms", "/terms"],
      ["Privacy", "/privacy"],
      ["Account", "/account"],
      ["Orders", "/orders"],
    ]);
  });

  it("keeps the wordmark decorative and the production copyright line", () => {
    const { container } = render(<AtelierFooter />);

    const wordmark = container.querySelector(".wordmark");
    expect(wordmark).toHaveAttribute("aria-hidden", "true");
    expect(wordmark?.textContent).toBe("tended.");

    expect(
      screen.getByText(
        new RegExp(`${new Date().getFullYear()} tended\\. All rights reserved\\.`),
      ),
    ).toBeInTheDocument();
  });

  it("omits the mockup's unbacked location and voice claims", () => {
    render(<AtelierFooter />);

    for (const demo of [
      /porto/i,
      /drop 04/i,
      /all objects answerable/i,
      /built for the long edit/i,
    ]) {
      expect(screen.queryByText(demo)).toBeNull();
    }
  });
});

describe("atelier header offset token", () => {
  it("defines --atelier-head-h for the sticky filter offset", () => {
    const css = readFileSync(
      path.join(process.cwd(), "app/globals.css"),
      "utf8",
    );

    // Tall default and the mockup's 4rem step at <=680px, in every token block.
    expect(css.match(/--atelier-head-h: 4\.5rem/g)?.length).toBeGreaterThanOrEqual(
      3,
    );
    expect(css).toContain("--atelier-head-h: 4rem");
    expect(css).toContain("--spacing-atelier-head: var(--atelier-head-h)");
  });
});

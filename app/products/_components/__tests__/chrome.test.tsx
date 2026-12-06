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
  it("renders the wordmark, the long search and the real tool hrefs", () => {
    render(<AtelierHeader />);

    expect(screen.getByRole("link", { name: "tended. home" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(
      screen.getByRole("search", { name: "Product search" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("searchbox", { name: "Search products" }),
    ).toHaveAttribute("placeholder", "Search products…");
    expect(screen.getByRole("link", { name: /favorites/i })).toHaveAttribute(
      "href",
      "/favorites",
    );
    expect(screen.getByRole("link", { name: /cart/i })).toHaveAttribute(
      "href",
      "/cart",
    );
  });

  it("drops the Shop and Newest links and the Primary nav (user decision)", () => {
    render(<AtelierHeader />);

    expect(screen.queryByRole("link", { name: "Shop" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Newest" })).toBeNull();
    expect(screen.queryByRole("navigation", { name: "Primary" })).toBeNull();
  });

  it("is fixed-height and never wraps (R1)", () => {
    const { container } = render(<AtelierHeader />);

    const header = container.querySelector("header");
    expect(header).not.toBeNull();
    expect(header?.className).toContain("h-[var(--atelier-head-h)]");
    expect(header?.className).toContain("sticky");
    expect(header?.className).toContain("top-0");

    const row = header?.firstElementChild;
    expect(row?.className).toContain("flex-nowrap");
    expect(row?.className).not.toContain("flex-wrap");

    // Below md the search hides (shell parity) and the brand and three 44px
    // tools outgrow the row, so it scrolls horizontally with the scrollbar
    // hidden: both keep account reachable at 320.
    expect(row?.className).toContain("max-md:overflow-x-auto");
    expect(row?.className).toContain("max-md:no-scrollbar");

    // 44px targets on every control.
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

  it("renders the wordmark in Geist, not the display serif", () => {
    render(<AtelierHeader />);

    const wordmark = screen.getByRole("link", { name: "tended. home" });
    expect(wordmark.className).not.toContain("font-display");
    expect(wordmark.className).toContain("font-semibold");
    expect(wordmark.className).toContain("tracking-tight");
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

  it("renders the long search input instead of the icon link", () => {
    render(<AtelierHeader />);

    expect(
      screen.queryByRole("link", { name: "Search the catalogue" }),
    ).toBeNull();
    expect(
      screen.getByRole("search", { name: "Product search" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("searchbox", { name: "Search products" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
  });

  it("styles favorites, cart and account with the shell lime hover", () => {
    render(<AtelierHeader />);

    for (const name of [/favorites/i, /cart/i]) {
      const control = screen.getByRole("link", { name });
      expect(control.className).toContain("rounded-full");
      expect(control.className).toContain("border-line");
      expect(control.className).toContain("hover:bg-action");
      expect(control.className).toContain("hover:text-action-foreground");
      expect(control.className).not.toContain("hover:bg-panel-2");
      // Idle state stays ghost: no base bg-action fill, only the hover one.
      expect(control.className).not.toMatch(/(^| )bg-action( |$)/);
    }

    const account = screen.getByRole("button", { name: "Sign in" });
    expect(account.className).toContain("hover:bg-action");
    expect(account.className).toContain("hover:text-action-foreground");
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

    // Filter-bar heights are tokens too: the stacked (sort on its own row)
    // and inline (all controls on one row) cases #catalogue must clear.
    expect(css).toContain("--atelier-filter-h: 7rem");
    expect(css).toContain("--atelier-filter-h-inline: 3.75rem");
  });
});

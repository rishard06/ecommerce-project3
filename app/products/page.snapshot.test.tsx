// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * V1 products-page composition: cream ticker, editorial masthead, filter
 * rail, featured rail, asymmetric 12-column edit, and the pagination footer.
 *
 * ProductCard is stubbed to a title so this snapshot pins the page layout and
 * grid spans; the card has its own rendered-output snapshot.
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
    title,
    emphasis,
    index,
  }: {
    slug: string;
    title: string;
    emphasis?: string;
    index?: number;
  }) => (
    <article data-card={slug} data-emphasis={emphasis} data-index={index}>
      {title}
    </article>
  ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/lib/auth-client", () => ({
  useSession: () => ({ data: null, isPending: false }),
}));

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

import ProductsPage from "./page";

const PAGE = ["desk-21", "desk-22", "desk-23"];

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

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getCategories.mockResolvedValue([
    { slug: "office", name: "Office" },
    { slug: "textiles", name: "Textiles" },
  ]);
  mocks.getProducts.mockResolvedValue({
    products: PAGE.map(productSummary),
    total: 42,
    skip: 0,
    take: 20,
  });
  mocks.getFeatureProducts.mockResolvedValue(
    PAGE.slice(0, 2).map((slug) => ({ ...productSummary(slug), isPopular: true })),
  );
});

afterEach(cleanup);

describe("ProductsPage snapshot", () => {
  it("matches the V1 editorial gallery output", async () => {
    const ui = await ProductsPage({ searchParams: Promise.resolve({}) });
    const { container } = render(ui);

    expect(container.innerHTML).toMatchSnapshot();
  });
});

// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * V1 "also in the edit" rail. ProductCard is stubbed to its title so the
 * snapshot pins the rail structure (heading, snap track, item widths) without
 * duplicating the card's own snapshot.
 */
vi.mock("../ProductCard", () => ({
  default: ({ title, index }: { title: string; index?: number }) => (
    <article data-index={index}>{title}</article>
  ),
}));

import FeaturedProductsRow from "../FeaturedProductsRow";

const products = [
  {
    slug: "archive-lamp",
    title: "Archive lamp",
    description: "Warm light, thin brass.",
    priceCents: 24000,
    image: "/landing/deck-1.webp",
    rating: 4.9,
    categorySlug: "lighting",
    categoryName: "Lighting",
    defaultVariantId: "variant-lamp",
    isPopular: true,
  },
  {
    slug: "linen-runner",
    title: "Linen runner",
    description: "Stonewashed, mended once.",
    priceCents: 6400,
    image: "/landing/deck-2.webp",
    rating: 4.8,
    categorySlug: "textiles",
    categoryName: "Textiles",
    defaultVariantId: "variant-runner",
    isPopular: false,
  },
];

afterEach(cleanup);

describe("FeaturedProductsRow snapshot", () => {
  it("matches the snap rail output", () => {
    const { container, getByRole } = render(
      <FeaturedProductsRow products={products} />,
    );

    expect(getByRole("list")).toBeTruthy();
    expect(getByRole("heading", { name: "You may also like" })).toBeTruthy();
    expect(container.innerHTML).toMatchSnapshot();
  });
});

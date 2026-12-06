// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import ProductsLoading from "./loading";

afterEach(cleanup);

describe("products loading skeleton", () => {
  it("announces itself as the products loading state", () => {
    render(<ProductsLoading />);

    expect(
      screen.getByRole("status", { name: "Loading products" }),
    ).toBeDefined();
  });

  it("mirrors the atelier chrome offsets, never the old nav token", () => {
    const { container } = render(<ProductsLoading />);
    const html = container.innerHTML;

    expect(html).toContain("h-[var(--atelier-head-h)]");
    expect(html).toContain("top-atelier-head");
    expect(html).not.toContain("var(--nav-h)");
  });

  it("keeps the sticky stack: header pins top-0, filter bar below it", () => {
    const { container } = render(<ProductsLoading />);

    const stickies = Array.from(container.querySelectorAll(".sticky"));
    expect(stickies.length).toBeGreaterThanOrEqual(2);
    expect(stickies[0].className).toContain("top-0");
    expect(stickies[1].className).toContain("top-atelier-head");
  });

  it("renders the asymmetric gallery spans, not a generic grid", () => {
    const { container } = render(<ProductsLoading />);
    const html = container.innerHTML;

    expect(html).toContain("min-[981px]:col-span-7");
    expect(html).toContain("min-[981px]:col-span-5");
    expect(html).toContain("min-[981px]:col-span-8");

    const gallery = container.querySelector("ul");
    expect(gallery).not.toBeNull();
    expect(gallery?.querySelectorAll(":scope > li")).toHaveLength(8);
  });

  it("drops the old generic shop sidebar", () => {
    const { container } = render(<ProductsLoading />);

    expect(container.innerHTML).not.toContain("glass-component");
    expect(container.innerHTML).not.toContain("font-display");
  });
});

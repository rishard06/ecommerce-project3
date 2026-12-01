import { describe, expect, it } from "vitest";

import { isSearchSort } from "../../search";
import { SORT_OPTIONS, buildSortHref } from "../sort-href";

describe("buildSortHref", () => {
  it("preserves category and q, resets skip, and never emits a cursor", () => {
    expect(buildSortHref({ category: "ceramics", q: "bowl" }, "price-asc")).toBe(
      "/products?category=ceramics&q=bowl&sort=price-asc&skip=0",
    );
  });

  it("omits category and q when absent", () => {
    expect(buildSortHref({}, "newest")).toBe("/products?sort=newest&skip=0");
  });

  it("round-trips each non-default sort value", () => {
    for (const { value } of SORT_OPTIONS.filter(
      (option) => option.value !== "relevance",
    )) {
      const href = buildSortHref({}, value);
      const sort = new URL(href, "http://localhost").searchParams.get("sort");
      expect(sort).toBe(value);
      expect(isSearchSort(sort ?? undefined)).toBe(true);
    }
  });

  it("treats relevance as the default view with no sort or cursor", () => {
    expect(buildSortHref({}, "relevance")).toBe("/products?skip=0");
    expect(buildSortHref({}, "relevance")).not.toContain("sort=");
    expect(buildSortHref({}, "relevance")).not.toContain("cursor");
    expect(buildSortHref({ category: "ceramics", q: "bowl" }, "relevance")).toBe(
      "/products?category=ceramics&q=bowl&skip=0",
    );
  });

  it("never emits a cursor param", () => {
    for (const { value } of SORT_OPTIONS) {
      expect(buildSortHref({ category: "ceramics", q: "x" }, value)).not.toContain(
        "cursor",
      );
    }
  });

  it("rejects an unknown sort at the call site via isSearchSort", () => {
    expect(isSearchSort("bogus")).toBe(false);
    expect(isSearchSort(undefined)).toBe(false);
  });

  it("exposes the approved labels in order", () => {
    expect(SORT_OPTIONS.map((o) => [o.value, o.label])).toEqual([
      ["relevance", "Featured"],
      ["newest", "Newest"],
      ["rating", "Top rated"],
      ["price-asc", "Price: low to high"],
      ["price-desc", "Price: high to low"],
    ]);
  });
});

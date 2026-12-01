import type { SearchSort } from "@/features/products/search";

/** Sort options in display order. Labels are the approved storefront copy. */
export const SORT_OPTIONS: readonly { value: SearchSort; label: string }[] = [
  { value: "relevance", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "rating", label: "Top rated" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

/**
 * Server-driven sort href. Keeps category and q, sets sort, and resets paging
 * to the first page. Never emits a cursor, so a price sort can't inherit a
 * keyset position from another ordering. Relevance is the default browse view,
 * so it is expressed by omitting `sort` rather than writing it out.
 */
export function buildSortHref(
  current: { category?: string; q?: string },
  sort: SearchSort,
): string {
  const params = new URLSearchParams();
  if (current.category) params.set("category", current.category);
  if (current.q) params.set("q", current.q);
  if (sort !== "relevance") params.set("sort", sort);
  params.set("skip", "0");
  return `/products?${params.toString()}`;
}

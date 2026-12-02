import Link from "next/link";

interface EmptyStateProps {
  kind: "category" | "search";
  /** The search term, shown in the search copy. */
  query?: string;
}

/**
 * Empty listing state. The reset link is a full reset to the bare catalogue
 * (`/products`), so it drops every filter, sort, and view. No h1 here: the
 * masthead owns the page heading.
 */
export function EmptyState({ kind, query }: EmptyStateProps) {
  const message =
    kind === "search"
      ? query
        ? `No products found for “${query}”.`
        : "No products match this search."
      : "No products in this category yet.";

  return (
    <div className="mt-10 flex min-h-[26rem] flex-col items-center justify-center gap-4 rounded-[1.25rem] border border-dashed border-line-strong bg-panel px-6 py-16 text-center">
      <p className="text-[0.6875rem] font-medium tracking-[0.18em] text-gray-tertiary uppercase">
        Objects — the edit
      </p>
      <p className="max-w-[38ch] font-display text-[clamp(1.5rem,2.4vw,2rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-gray-primary">
        {message}
      </p>
      <Link
        href="/products"
        className="press mt-2 inline-flex min-h-12 items-center rounded-full bg-action px-5 text-[0.6875rem] font-semibold tracking-[0.12em] text-action-foreground uppercase hover:bg-action-hover"
      >
        View all products
      </Link>
    </div>
  );
}

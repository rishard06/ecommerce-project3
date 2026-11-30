import type { StorefrontProductSummary } from "@/features/catalog/server/catalog-view";
import ProductCard from "./ProductCard";
import FeaturedRail from "./FeaturedRail";

const HEADING_ID = "products-featured-heading";

/**
 * "You may also like" rail above the /products grid.
 *
 * Scroll position owns the state: touch scrolls natively, mouse/pen drags
 * via `<FeaturedRail>` (1:1 tracking, proximity snap on release), keyboard
 * focus scrolls natively. Cards are the grid's own editorial ProductCard,
 * which keeps the Popular state, add-to-cart, and favorites behaviour
 * identical. The label stays distinct from the landing carousel's "Product
 * highlights" so the two regions are distinguishable to assistive tech.
 */
export default function FeaturedProductsRow({
  products,
}: {
  products: StorefrontProductSummary[];
}) {
  if (products.length === 0) return null;

  return (
    <section
      aria-labelledby={HEADING_ID}
      className="mt-10 border-y border-line py-8 md:py-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[0.625rem] font-medium tracking-[0.16em] text-gray-tertiary uppercase">
            Also in the edit
          </p>
          <h2
            id={HEADING_ID}
            className="mt-1 font-display text-[clamp(1.5rem,2.4vw,2rem)] leading-none font-semibold tracking-[-0.03em] text-gray-primary"
          >
            You may also like
          </h2>
        </div>
        <p className="text-[0.625rem] font-medium tracking-[0.14em] text-gray-tertiary uppercase">
          Top-rated picks — drag to explore
        </p>
      </div>

      {/* role="list" restores list semantics that flex layout drops in Safari. */}
      <FeaturedRail>
        {products.map((product, index) => (
          <li
            key={product.slug}
            className="w-[min(17rem,80vw)] shrink-0 snap-start sm:w-72"
          >
            <ProductCard
              slug={product.slug}
              variantId={product.defaultVariantId}
              title={product.title}
              priceCents={product.priceCents}
              image={product.image}
              description={product.description}
              isPopular={product.isPopular}
              categoryName={product.categoryName}
              index={index + 1}
              preload={index === 0}
              imageSizes="(min-width: 640px) 288px, 80vw"
            />
          </li>
        ))}
      </FeaturedRail>
    </section>
  );
}

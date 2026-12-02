// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The real ProductCard, with only motion's rendering plumbing stubbed:
 * `motion.article` becomes a plain article that records its props, so tests can
 * assert the tactile feedback contract without driving real gestures.
 */
const mocks = vi.hoisted(() => ({ reducedMotion: false, push: vi.fn() }));
const articleProps: Record<string, any>[] = [];

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>();
  const ReactMod = await import("react");
  const StubArticle = ReactMod.forwardRef(function StubArticle(
    { children, ...props }: { children?: React.ReactNode } & Record<string, any>,
    ref: React.ForwardedRef<HTMLElement>,
  ) {
    articleProps.push(props);
    const {
      whileHover: _whileHover,
      whileTap: _whileTap,
      transition: _transition,
      initial: _initial,
      animate: _animate,
      exit: _exit,
      variants: _variants,
      ...domProps
    } = props;

    return (
      <article ref={ref} {...domProps}>
        {children}
      </article>
    );
  });

  return {
    ...actual,
    useReducedMotion: () => mocks.reducedMotion,
    // `motion` is a proxy, so a spread would lose every element; wrap it and
    // swap only the article element.
    motion: new Proxy(actual.motion, {
      get(target, prop, receiver) {
        if (prop === "article") return StubArticle;
        return Reflect.get(target, prop, receiver);
      },
    }),
  };
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/lib/auth-client", () => ({
  useSession: () => ({ data: null, isPending: false }),
}));

import ProductCard from "../ProductCard";
import { spring } from "@/lib/motion";

const PRODUCT = {
  slug: "dummy-93",
  variantId: "variant-93",
  title: "Felted wool throw",
  priceCents: 6800,
  image: "/landing/deck-1.webp",
  description: "A quiet layer for slow evenings.",
};

function renderCard() {
  articleProps.length = 0;
  return render(<ProductCard {...PRODUCT} />);
}

function cardMotionProps(): Record<string, any> {
  const props = articleProps[articleProps.length - 1];
  if (!props) {
    throw new Error("ProductCard root is not a motion.article");
  }
  return props;
}

afterEach(cleanup);

beforeEach(() => {
  mocks.reducedMotion = false;
  mocks.push.mockClear();
});

describe("ProductCard tactile feedback", () => {
  it("lifts on hover and compresses on press with the smooth spring", () => {
    const { container } = renderCard();
    const props = cardMotionProps();

    // V1 gallery: a 4px lift and a 0.975 press, both owned by motion so the
    // interruptible spring can take over mid-gesture.
    expect(props.whileHover).toEqual({ y: -3 });
    expect(props.whileTap).toEqual({ scale: 0.975 });
    expect(props.transition).toBe(spring.smooth);

    // Border/shadow are CSS-only polish; the transform never doubles up.
    expect(props.className).toContain("transition-[border-color,box-shadow]");
    expect(props.className).toContain("catalogue-card");
    expect(props.className).not.toContain("hover:-translate-y-0.5");

    const image = container.querySelector("img");
    expect(image?.className).toContain("group-hover:scale-[1.035]");
    expect(image?.className).toContain("aspect-[4/3]");
  });

  it("renders the card static under prefers-reduced-motion", () => {
    mocks.reducedMotion = true;
    const { container, getByRole } = renderCard();
    const props = cardMotionProps();

    // No motion props at all: the card cannot animate.
    expect(props.whileHover).toBeUndefined();
    expect(props.whileTap).toBeUndefined();
    expect(props.transition).toBeUndefined();

    // CSS transitions/transforms are gated too, so hover produces no movement.
    expect(props.className).not.toContain("transition-[border-color,box-shadow]");
    expect(props.className).not.toContain("hover:shadow-lift");
    expect(props.className).not.toContain("hover:border-line-strong");
    const image = container.querySelector("img");
    expect(image?.className).not.toContain("group-hover:scale-[1.035]");
    expect(image?.className).not.toContain("transition-transform");
    expect(image?.className).not.toContain("duration-300");

    // The content still renders and stays interactive.
    const overlay = getByRole("link", { name: `View ${PRODUCT.title}` });
    expect(overlay.getAttribute("href")).toBe(`/products/${PRODUCT.slug}`);
    expect(
      getByRole("button", { name: `Add ${PRODUCT.title} to cart` }),
    ).toBeTruthy();
    expect(container.textContent).toContain(PRODUCT.title);
    expect(container.textContent).toContain("$68.00");
  });

  it("drops the media zoom and transition on the hero under reduced motion", () => {
    mocks.reducedMotion = true;
    const { container } = render(
      <ProductCard {...PRODUCT} emphasis="hero" layout="horizontal" />,
    );

    const image = container.querySelector("img");
    expect(image?.className).not.toContain("transition-transform");
    expect(image?.className).not.toContain("group-hover:scale-[1.035]");
    expect(image?.className).not.toContain("duration-300");
    expect(cardMotionProps().whileHover).toBeUndefined();
    expect(cardMotionProps().whileTap).toBeUndefined();
  });

  it("keeps the media zoom and transition when motion is allowed", () => {
    mocks.reducedMotion = false;
    const { container } = renderCard();

    const image = container.querySelector("img");
    expect(image?.className).toContain("transition-transform");
    expect(image?.className).toContain("duration-300");
    expect(image?.className).toContain("group-hover:scale-[1.035]");
  });
});

describe("ProductCard gallery layout", () => {
  it("splits the hero and the single-result card horizontally at 1080", () => {
    const { container } = render(
      <ProductCard {...PRODUCT} emphasis="hero" layout="horizontal" />,
    );

    // R-1080: the card-internal split starts at 1080, not Tailwind's lg
    // (1024). Grid spans stay keyed at 981 (Task 4 owns those).
    const card = cardMotionProps().className;
    expect(card).toContain("min-[1080px]:grid");
    expect(card).toContain("min-[1080px]:grid-cols-[1.04fr_0.96fr]");
    expect(card).not.toContain("lg:grid");
    expect(card).not.toContain("lg:grid-cols");

    const media = container.querySelector('[data-card-media="true"]');
    expect(media?.className).toContain("min-[1080px]:min-h-[25rem]");
    expect(media?.className).toContain("min-[1080px]:border-r");
    expect(media?.className).not.toContain("lg:min-h-[25rem]");

    const image = container.querySelector("img");
    expect(image?.className).toContain("aspect-[4/3]");
    expect(image?.className).toContain("min-[1080px]:size-full");
    expect(image?.className).not.toContain("lg:size-full");
    expect(card).not.toContain("min-[681px]:grid");
  });

  it("splits list rows horizontally at 681 with a fixed thumbnail", () => {
    const { container } = render(
      <ProductCard {...PRODUCT} index={3} layout="list" />,
    );

    const card = cardMotionProps().className;
    expect(card).toContain("min-[681px]:grid");
    expect(card).toContain(
      "min-[681px]:grid-cols-[clamp(9rem,18vw,15rem)_minmax(0,1fr)]",
    );
    expect(card).not.toContain("min-[1080px]:grid");
    expect(card).not.toContain("min-[1080px]:grid-cols");

    const media = container.querySelector('[data-card-media="true"]');
    expect(media?.className).toContain("min-[681px]:border-r");
    expect(media?.className).toContain("min-[681px]:border-b-0");
    expect(media?.className).not.toContain("min-[1080px]:min-h-[25rem]");

    const image = container.querySelector("img");
    expect(image?.className).toContain("min-[681px]:size-full");
    expect(image?.className).not.toContain("min-[1080px]:size-full");
  });
});

describe("ProductCard action colour", () => {
  it("keeps the default add-to-cart control outlined, not lime", () => {
    const { getByRole } = renderCard();
    const cta = getByRole("button", { name: `Add ${PRODUCT.title} to cart` });

    // Craft law: no more than three lime elements per viewport. Only the
    // hero card spends the accent on its CTA; every other card is outlined.
    expect(cta.className).toContain("border-line-strong");
    expect(cta.className).not.toContain("bg-action");
  });

  it("fills the hero CTA with the single action token", () => {
    const { getByRole } = render(
      <ProductCard {...PRODUCT} emphasis="hero" />,
    );
    const cta = getByRole("button", { name: `Add ${PRODUCT.title} to cart` });

    expect(cta.className).toContain("bg-action");
    expect(cta.className).toContain("text-action-foreground");
    expect(cta.className).not.toContain("bg-accent-500");
    expect(cta.className).not.toContain("text-gray-primary");
  });
});

describe("ProductCard quick view", () => {
  it("opens a native dialog from a 44px labelled trigger", () => {
    const { getByRole, container } = renderCard();

    const trigger = getByRole("button", {
      name: `Quick view: ${PRODUCT.title}`,
    });
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(trigger.className).toContain("size-11");

    const dialog = container.querySelector("dialog");
    expect(dialog).not.toBeNull();
    expect(dialog!.getAttribute("aria-label")).toBe(
      `${PRODUCT.title} — quick view`,
    );
    expect(dialog!.className).toContain("catalogue-qv");
  });
});

describe("ProductCard prices", () => {
  it("renders every price with tabular figures", () => {
    const { getAllByText } = renderCard();

    // Tabular figures keep prices from jittering as digits change and align
    // price columns across cards. The footer and quick-view dialog both show
    // the same price and must both use them.
    const prices = getAllByText("$68.00");
    expect(prices.length).toBeGreaterThan(0);
    for (const price of prices) {
      expect(price.className).toContain("tabular-nums");
    }
  });
});

const ANATOMY = { ...PRODUCT, categoryName: "Ceramics", index: 3 };

describe("ProductCard atelier anatomy", () => {
  it("uses a 4:3 media panel with a 1.25rem radius on a panel tone", () => {
    const { container } = render(<ProductCard {...ANATOMY} />);

    const image = container.querySelector("img");
    expect(image?.className).toContain("aspect-[4/3]");
    expect(image?.className).toContain("rounded-[1.25rem]");
    expect(cardMotionProps().className).toContain("rounded-[1.25rem]");
    expect(cardMotionProps().className).toMatch(/(^|\s)bg-panel(\s|$)/);
  });

  it("alternates the media panel tone by list position parity", () => {
    const second = render(<ProductCard {...PRODUCT} index={2} />);
    const secondMedia = second.container.querySelector(
      '[data-card-media="true"]',
    );
    // Even position: neutral panel.
    expect(secondMedia?.className).toMatch(/(^|\s)bg-panel(\s|$)/);
    second.unmount();

    const third = render(<ProductCard {...PRODUCT} index={3} />);
    const thirdMedia = third.container.querySelector(
      '[data-card-media="true"]',
    );
    // Odd position: raised panel-2, so adjacent cards alternate.
    expect(thirdMedia?.className).toMatch(/(^|\s)bg-panel-2(\s|$)/);
    // The card body stays the neutral surface; only the media panel shifts.
    expect(cardMotionProps().className).toMatch(/(^|\s)bg-panel(\s|$)/);
    third.unmount();

    // The hero always leads on panel-2, whatever its parity.
    const hero = render(
      <ProductCard {...PRODUCT} index={1} emphasis="hero" />,
    );
    const heroMedia = hero.container.querySelector('[data-card-media="true"]');
    expect(heroMedia?.className).toMatch(/(^|\s)bg-panel-2(\s|$)/);
    expect(cardMotionProps().className).toMatch(/(^|\s)bg-panel-2(\s|$)/);
  });

  it("sizes the index pill, heart and quick-view pill at 44px", () => {
    const { getByText, getByRole } = render(<ProductCard {...ANATOMY} />);

    expect(getByText("03").className).toContain("size-11");
    expect(
      getByRole("button", { name: `Save ${PRODUCT.title} to favorites` }).className,
    ).toContain("size-11");
    expect(
      getByRole("button", { name: `Quick view: ${PRODUCT.title}` }).className,
    ).toContain("size-11");
  });

  it("sets category and number as 10px tracked caps", () => {
    const { getByText } = render(<ProductCard {...ANATOMY} />);

    const meta = getByText("Ceramics — No. 03");
    expect(meta.className).toContain("text-[0.625rem]");
    expect(meta.className).toContain("tracking-[0.16em]");
    expect(meta.className).toContain("uppercase");
  });

  it("sets the title in Fraunces and clamps the description to two lines", () => {
    const { getByRole, getAllByText } = render(<ProductCard {...ANATOMY} />);

    expect(getByRole("heading", { name: PRODUCT.title }).className).toContain(
      "font-display",
    );
    expect(getAllByText(PRODUCT.description)[0].className).toContain("line-clamp-2");
  });

  it("shows the footer price on the 1.5rem token with a 44px add button and no swatches", () => {
    const { getAllByText, getByRole, container } = render(
      <ProductCard {...ANATOMY} />,
    );

    expect(getAllByText("$68.00")[0].className).toContain("text-[1.5rem]");
    expect(getAllByText("$68.00")[0].className).toContain("text-accent-text");
    expect(getAllByText("$68.00")[0].className).not.toContain("text-gray-primary");
    expect(
      getByRole("button", { name: `Add ${PRODUCT.title} to cart` }).className,
    ).toContain("size-11");
    expect(container.querySelectorAll('[role="radio"], [data-swatch]').length).toBe(0);
    expect(container.textContent).not.toMatch(/specs|finish|swatch/i);
  });

  it("gives the hero a larger title and price", () => {
    const { getAllByText, getByRole } = render(
      <ProductCard {...ANATOMY} emphasis="hero" layout="horizontal" />,
    );

    expect(getAllByText("$68.00")[0].className).toContain("text-[1.75rem]");
    expect(getByRole("heading", { name: PRODUCT.title }).className).toContain(
      "text-[clamp(1.875rem,2.6vw,2.75rem)]",
    );
  });

  it("keeps the hover lift, border, shadow and 160-300ms media scale on the card", () => {
    const { container } = renderCard();

    const card = cardMotionProps().className;
    expect(card).toContain("hover:border-line-strong");
    expect(card).toContain("hover:shadow-lift");
    expect(card).toContain("duration-300");

    const image = container.querySelector("img");
    expect(image?.className).toContain("group-hover:scale-[1.035]");
    expect(image?.className).toContain("duration-300");
    expect(image?.className).not.toContain("duration-700");
  });

  it("keeps quick view visible without hover so touch widths can reach it", () => {
    const { getByRole } = renderCard();

    const trigger = getByRole("button", { name: `Quick view: ${PRODUCT.title}` });
    expect(trigger.className).not.toContain("opacity-0");
    expect(trigger.className).not.toContain("group-hover:opacity");
    expect(trigger.className).not.toContain("hidden");
  });

  it("restyles the dialog without finish options or hardcoded currency", () => {
    const { container, queryByText } = renderCard();

    expect(queryByText(/finish/i)).toBeNull();
    expect(container.querySelectorAll("dialog").length).toBe(1);
    expect(container.textContent).not.toMatch(/[€£¥]/);
  });

  it("puts the quick-view dialog price on the same accent role as the card", () => {
    const { container, getAllByText } = renderCard();

    const dialogPrice = container.querySelector("dialog p.font-display");
    expect(dialogPrice?.textContent).toBe("$68.00");
    expect(dialogPrice?.className).toContain("text-accent-text");
    expect(dialogPrice?.className).not.toContain("text-gray-primary");
    expect(getAllByText("$68.00").length).toBeGreaterThan(1);
  });
});

describe("ProductCard auth-gated actions", () => {
  it("redirects a signed-out favourite press to /login without toggling", () => {
    const { getByRole } = renderCard();

    getByRole("button", { name: `Save ${PRODUCT.title} to favorites` }).click();

    expect(mocks.push).toHaveBeenCalledWith("/login");
  });

  it("redirects a signed-out add-to-cart press to /login", () => {
    const { getByRole } = renderCard();

    getByRole("button", { name: `Add ${PRODUCT.title} to cart` }).click();

    expect(mocks.push).toHaveBeenCalledWith("/login");
  });
});

import type { CSSProperties } from "react";
import Hero from "@/components/marketing/Hero";

/**
 * Direction C hero shell.
 *
 * The sticky navigation owns the page's fixed bar; this `<header>` is the
 * full-bleed hero below it. The background is the C mockup's radial wash
 * (`.hero` in globals.css) plus three decorative blobs: the blobs are
 * `absolute` and clipped by the `.hero` frame, so they can never paint over
 * the catalog. There is deliberately no viewport-fixed mesh child: a fixed
 * `-z-10` layer inside this `z-0` stacking context would paint above the
 * unpositioned `<main>` and wash the whole page.
 *
 * The hero pulls up under the announcement + nav (negative margin) with equal
 * top padding, so its background starts at viewport top (y=0) while the copy
 * stays clear of the overlay. Bars stay on top via their z-index (nav z-50,
 * announcement z-40, hero z-0).
 */
const MESH_BLOBS: ReadonlyArray<CSSProperties> = [
  {
    backgroundImage:
      "radial-gradient(circle at 40% 40%, var(--mesh-mid), var(--mesh-deep) 70%)",
  },
  {
    backgroundImage:
      "radial-gradient(circle, var(--mesh-mid), var(--mesh-deep) 72%)",
  },
  {
    backgroundImage:
      "radial-gradient(circle, var(--mesh-lime), var(--mesh-mid) 65%)",
  },
];

export default function Header() {
  return (
    <header className="hero relative z-0 -mt-[calc(var(--announcement-h)+var(--nav-h))] pt-[calc(var(--announcement-h)+var(--nav-h))] text-foreground">
      <div
        className="mesh pointer-events-none absolute inset-[-15%] z-0 opacity-70 blur-[64px]"
        aria-hidden="true"
      >
        <span
          style={MESH_BLOBS[0]}
          className="absolute top-[-6%] left-[52%] h-[38vw] w-[46vw] rounded-full opacity-70 blur-[30px]"
        />
        <span
          style={MESH_BLOBS[1]}
          className="absolute top-[34%] left-[-8%] size-[30vw] rounded-full opacity-55"
        />
        <span
          style={MESH_BLOBS[2]}
          className="absolute right-[2%] bottom-[-14%] size-[24vw] rounded-full opacity-40"
        />
      </div>

      <div className="shell relative z-10">
        <Hero />
      </div>
    </header>
  );
}

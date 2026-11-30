import Hero from "@/components/marketing/Hero";
import MeshBlobs from "@/components/marketing/MeshBlobs";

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
 * announcement z-40, hero z-0). The mesh layer is the shared `<MeshBlobs />`.
 */
export default function Header() {
  return (
    <header className="hero relative z-0 -mt-[calc(var(--announcement-h)+var(--nav-h))] pt-[calc(var(--announcement-h)+var(--nav-h))] text-foreground">
      <MeshBlobs />

      <div className="shell relative z-10">
        <Hero />
      </div>
    </header>
  );
}

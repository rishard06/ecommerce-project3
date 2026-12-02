import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * Atelier craft band: brand copy only. The mockup's design-life and repairable
 * stats and its repair-policy line are unbacked, so they never render. The art
 * is the real landing asset, decorative (`alt=""`) because the copy carries
 * the meaning.
 */
export function CraftBand() {
  return (
    <section
      aria-labelledby="atelier-craft-heading"
      className="shell mt-16 print:hidden"
    >
      <div className="grid overflow-clip border-y border-line bg-[linear-gradient(120deg,var(--panel),var(--panel-2))] min-[981px]:grid-cols-[0.9fr_1.1fr]">
        <div className="relative aspect-[4/3] overflow-clip border-b border-line min-[981px]:aspect-auto min-[981px]:min-h-[380px] min-[981px]:border-r min-[981px]:border-b-0">
          <Image
            src="/landing/craft.webp"
            alt=""
            fill
            sizes="(min-width: 981px) 45vw, 100vw"
            className="object-cover"
          />
        </div>

        <div className="flex flex-col justify-center px-6 py-9 min-[981px]:px-12 min-[981px]:py-[52px]">
          <p className="text-[10.5px] font-semibold tracking-[0.22em] text-gray-tertiary uppercase">
            Our craft
          </p>
          <h2
            id="atelier-craft-heading"
            className="mt-3 mb-4 font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.03] font-semibold tracking-[-0.035em] text-gray-primary"
          >
            Made to be kept,
            <br />
            <em className="italic text-accent-text">not replaced.</em>
          </h2>
          <p className="max-w-[42ch] text-sm leading-relaxed text-gray-secondary">
            We pick materials that age well and joints that hold — the
            unglamorous decisions that decide whether something lasts a year or
            a decade.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-5">
            <Link
              href="#catalogue"
              className="group inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-action bg-action px-5 text-[13px] font-bold text-action-foreground transition-[background-color,color] duration-200 ease-out-quart hover:bg-action-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Browse the collection
              <ArrowRight
                data-icon="inline-end"
                className="size-4 transition-transform duration-200 ease-out-quart group-hover:translate-x-0.5 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CraftBand;

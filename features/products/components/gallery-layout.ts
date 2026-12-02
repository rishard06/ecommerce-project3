/**
 * Column spans for the /products 12-column gallery.
 *
 * Pure string mapping: no React, no layout JS. Base (below 981 px, including
 * the single column below 680 px) is `col-span-12` and is added by the caller.
 * Multi-column spans start at the spec 981 px breakpoint via Tailwind
 * arbitrary variants.
 */

/** Full-width field note band, shared by sorted and list modes. */
export const FIELD_NOTE_SORTED_SPAN = "col-span-12";

/** Uniform full-width card row for list mode. */
const LIST_ROW = "col-span-12";

const SINGLE = "min-[981px]:col-span-8 min-[981px]:col-start-3";
const TWO_UP_HALF = "min-[981px]:col-span-6";
const THREE_UP = "min-[981px]:col-span-4";
const HERO = "min-[981px]:col-span-7";
const FEATURE = "min-[981px]:col-span-5";
const STANDARD = "min-[981px]:col-span-4";

/**
 * Span classes for one card. List mode is a uniform full-width row. A sorted
 * gallery always uses the 4-col standard span, whatever the count. Unsorted
 * grid galleries use the count rules.
 */
export function getGallerySpan(
  count: number,
  position: number,
  sorted: boolean,
  view: "grid" | "list" = "grid",
): string {
  if (view === "list") return LIST_ROW;
  if (sorted) return STANDARD;
  if (count === 1) return SINGLE;
  if (count === 2) return TWO_UP_HALF;
  if (count === 3) return THREE_UP;
  if (count === 4) return TWO_UP_HALF;
  if (position === 0) return HERO;
  if (position === 1) return FEATURE;
  return STANDARD;
}

/** The field note moves to a full-width band at the end whenever a sort is active. */
export function shouldMoveFieldNoteFullWidth(sorted: boolean): boolean {
  return sorted;
}

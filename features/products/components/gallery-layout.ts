/**
 * Column spans for the /products 12-column gallery.
 *
 * Pure string mapping: no React, no layout JS. Base (below md) is
 * `col-span-12` and is added by the caller. Breakpoints are Tailwind `md`
 * (768 px) and `lg` (1024 px).
 */

/** Full-width field note band shown after a sort. */
export const FIELD_NOTE_SORTED_SPAN = "md:col-span-12 lg:col-span-12";

const SINGLE = "md:col-span-12 lg:col-span-8 lg:col-start-3";
const TWO_UP_HALF = "md:col-span-6 lg:col-span-6";
const THREE_UP = "md:col-span-6 lg:col-span-4";
const HERO = "md:col-span-12 lg:col-span-7";
const FEATURE = "md:col-span-6 lg:col-span-5";
const STANDARD = "md:col-span-6 lg:col-span-4";

/**
 * Span classes for one card. Count rules take precedence over the sorted rule
 * for 1, 2 and 4 results. Sorted galleries of any other size use 4 cols at lg.
 */
export function getGallerySpan(
  count: number,
  position: number,
  sorted: boolean,
): string {
  if (count === 1) return SINGLE;
  if (count === 2) return TWO_UP_HALF;
  if (count === 3) return THREE_UP;
  if (count === 4) return TWO_UP_HALF;
  if (sorted) return STANDARD;
  if (position === 0) return HERO;
  if (position === 1) return FEATURE;
  return STANDARD;
}

/** The field note moves to a full-width band at the end whenever a sort is active. */
export function shouldMoveFieldNoteFullWidth(sorted: boolean): boolean {
  return sorted;
}

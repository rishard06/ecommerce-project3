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
 * Span classes for one card. A sorted gallery always uses the 4-col standard
 * span, whatever the count. Unsorted galleries use the count rules.
 */
export function getGallerySpan(
  count: number,
  position: number,
  sorted: boolean,
): string {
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

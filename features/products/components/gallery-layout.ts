/**
 * Column spans for the /products 12-column gallery.
 *
 * Pure string mapping: no React, no layout JS. Three tiers:
 * - base (below 681 px): the caller adds `col-span-12`, a single column.
 * - `min-[681px]`: two-up. The hero spans 12, every other card spans 6.
 * - `min-[981px]`: the editorial table below.
 */

const TWO_UP = "min-[681px]";
const EDITORIAL = "min-[981px]";

/** Full-width field note band, shared by sorted and list modes. */
export const FIELD_NOTE_SORTED_SPAN = "col-span-12";

/** Uniform full-width card row for list mode. */
const LIST_ROW = "col-span-12";

const SINGLE = `${TWO_UP}:col-span-6 ${EDITORIAL}:col-span-8 ${EDITORIAL}:col-start-3`;
const TWO_UP_HALF = `${TWO_UP}:col-span-6 ${EDITORIAL}:col-span-6`;
const THREE_UP = `${TWO_UP}:col-span-6 ${EDITORIAL}:col-span-4`;
const HERO = `${TWO_UP}:col-span-12 ${EDITORIAL}:col-span-7`;
const FEATURE = `${TWO_UP}:col-span-6 ${EDITORIAL}:col-span-5`;
const STANDARD = `${TWO_UP}:col-span-6 ${EDITORIAL}:col-span-4`;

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

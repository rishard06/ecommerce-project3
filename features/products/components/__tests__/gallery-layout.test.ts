import { describe, expect, it } from "vitest";

import {
  FIELD_NOTE_SORTED_SPAN,
  getGallerySpan,
  shouldMoveFieldNoteFullWidth,
} from "../gallery-layout";

const TWO_UP = "min-[681px]";
const EDITORIAL = "min-[981px]";

describe("getGallerySpan tier table", () => {
  const cases: Array<{
    name: string;
    args: [number, number, boolean];
    expected: string;
  }> = [
    {
      name: "n=1 centres at 981 and is two-up (span 6) at 681",
      args: [1, 0, false],
      expected: `${TWO_UP}:col-span-6 ${EDITORIAL}:col-span-8 ${EDITORIAL}:col-start-3`,
    },
    {
      name: "n=2 is 6+6 at both tiers",
      args: [2, 1, false],
      expected: `${TWO_UP}:col-span-6 ${EDITORIAL}:col-span-6`,
    },
    {
      name: "n=3 is span 6 at 681 and 4+4+4 at 981",
      args: [3, 2, false],
      expected: `${TWO_UP}:col-span-6 ${EDITORIAL}:col-span-4`,
    },
    {
      name: "n=4 is 6+6 at both tiers",
      args: [4, 3, false],
      expected: `${TWO_UP}:col-span-6 ${EDITORIAL}:col-span-6`,
    },
    {
      name: "n>=5 hero is full width at 681 and span 7 at 981",
      args: [9, 0, false],
      expected: `${TWO_UP}:col-span-12 ${EDITORIAL}:col-span-7`,
    },
    {
      name: "n>=5 feature is span 6 at 681 and span 5 at 981",
      args: [9, 1, false],
      expected: `${TWO_UP}:col-span-6 ${EDITORIAL}:col-span-5`,
    },
    {
      name: "n>=5 rest is span 6 at 681 and span 4 at 981",
      args: [9, 8, false],
      expected: `${TWO_UP}:col-span-6 ${EDITORIAL}:col-span-4`,
    },
    {
      name: "sorted is span 6 at 681 and 4 at 981 for every count",
      args: [9, 5, true],
      expected: `${TWO_UP}:col-span-6 ${EDITORIAL}:col-span-4`,
    },
    {
      name: "sorted single result uses the sorted standard",
      args: [1, 0, true],
      expected: `${TWO_UP}:col-span-6 ${EDITORIAL}:col-span-4`,
    },
  ];

  for (const { name, args, expected } of cases) {
    it(name, () => {
      expect(getGallerySpan(...args)).toBe(expected);
    });
  }

  it("keeps the 981 editorial set for the spec hero", () => {
    expect(getGallerySpan(9, 0, false)).toContain(`${EDITORIAL}:col-span-7`);
  });

  it("at the 681 tier, the hero is 12 and no other grid card is wider than 6", () => {
    const tier = (span: string) =>
      span
        .split(" ")
        .filter((token) => token.startsWith(`${TWO_UP}:`))
        .map((token) => token.slice(TWO_UP.length + 1));

    expect(tier(getGallerySpan(9, 0, false))).toEqual(["col-span-12"]);
    for (const [count, position, sorted] of [
      [1, 0, false],
      [2, 0, false],
      [3, 1, false],
      [9, 1, false],
      [9, 8, false],
      [9, 2, true],
    ] as const) {
      expect(tier(getGallerySpan(count, position, sorted))).toEqual([
        "col-span-6",
      ]);
    }
  });

  it("emits no unprefixed span below 681 so the caller's base col-span-12 is the only span", () => {
    for (const [count, position, sorted] of [
      [1, 0, false],
      [2, 0, false],
      [3, 0, false],
      [9, 0, false],
      [9, 4, true],
    ] as const) {
      for (const token of getGallerySpan(count, position, sorted).split(" ")) {
        expect(token).toMatch(/^min-\[(681|981)px\]:/);
      }
    }
  });

  it("uses uniform full-width rows for every card in list mode", () => {
    for (const [count, position, sorted] of [
      [1, 0, false],
      [9, 0, false],
      [9, 1, false],
      [9, 4, true],
    ] as const) {
      expect(getGallerySpan(count, position, sorted, "list")).toBe(
        "col-span-12",
      );
    }
  });

  it("defaults view to grid", () => {
    expect(getGallerySpan(9, 0, false, "grid")).toBe(
      getGallerySpan(9, 0, false),
    );
  });
});

describe("shouldMoveFieldNoteFullWidth", () => {
  it("moves the field note to a full-width band only when sorted", () => {
    expect(shouldMoveFieldNoteFullWidth(true)).toBe(true);
    expect(shouldMoveFieldNoteFullWidth(false)).toBe(false);
  });

  it("exposes the full-width field note span shared by sorted and list modes", () => {
    expect(FIELD_NOTE_SORTED_SPAN).toBe("col-span-12");
  });
});

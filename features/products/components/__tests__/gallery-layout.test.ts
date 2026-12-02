import { describe, expect, it } from "vitest";

import {
  FIELD_NOTE_SORTED_SPAN,
  getGallerySpan,
  shouldMoveFieldNoteFullWidth,
} from "../gallery-layout";

describe("getGallerySpan", () => {
  it("centres a single result at 8 cols and keeps 4-col standards past position 1", () => {
    expect(getGallerySpan(1, 0, false)).toContain("min-[981px]:col-span-8");
    expect(getGallerySpan(9, 4, false)).toContain("min-[981px]:col-span-4");
    expect(getGallerySpan(9, 2, true)).toContain("min-[981px]:col-span-4");
  });

  it("centres a single result with start 3 at the spec breakpoint", () => {
    expect(getGallerySpan(1, 0, false)).toBe(
      "min-[981px]:col-span-8 min-[981px]:col-start-3",
    );
  });

  it("lays two results out as 6+6", () => {
    expect(getGallerySpan(2, 0, false)).toBe("min-[981px]:col-span-6");
    expect(getGallerySpan(2, 1, false)).toBe("min-[981px]:col-span-6");
  });

  it("lays three results out as 4+4+4 at the spec breakpoint", () => {
    for (const position of [0, 1, 2]) {
      expect(getGallerySpan(3, position, false)).toBe(
        "min-[981px]:col-span-4",
      );
    }
  });

  it("lays four results out as 6+6", () => {
    for (const position of [0, 1, 2, 3]) {
      expect(getGallerySpan(4, position, false)).toBe(
        "min-[981px]:col-span-6",
      );
    }
  });

  it("uses hero 7 / feature 5 / rest 4 for five or more unsorted results", () => {
    expect(getGallerySpan(5, 0, false)).toBe("min-[981px]:col-span-7");
    expect(getGallerySpan(9, 1, false)).toBe("min-[981px]:col-span-5");
    expect(getGallerySpan(9, 2, false)).toBe("min-[981px]:col-span-4");
    expect(getGallerySpan(9, 8, false)).toBe("min-[981px]:col-span-4");
  });

  it("gives every card 4 cols at the spec breakpoint when sorted", () => {
    for (const position of [0, 1, 2, 5, 8]) {
      expect(getGallerySpan(9, position, true)).toBe(
        "min-[981px]:col-span-4",
      );
    }
  });

  it("uses the standard 4-col span for sorted results of any count", () => {
    expect(getGallerySpan(1, 0, true)).toBe("min-[981px]:col-span-4");
    expect(getGallerySpan(2, 0, true)).toBe("min-[981px]:col-span-4");
    expect(getGallerySpan(3, 0, true)).toBe("min-[981px]:col-span-4");
    expect(getGallerySpan(4, 0, true)).toBe("min-[981px]:col-span-4");
  });

  it("uses the spec 981px breakpoint for the editorial set", () => {
    expect(getGallerySpan(9, 0, false)).toContain("min-[981px]:col-span-7");
  });

  it("keeps the base single column below 680 to the caller (no md/lg classes)", () => {
    for (const [count, position, sorted] of [
      [1, 0, false],
      [2, 0, false],
      [3, 0, false],
      [9, 0, false],
      [9, 4, true],
    ] as const) {
      expect(getGallerySpan(count, position, sorted)).not.toMatch(/\b(md|lg):/);
    }
  });

  it("uses uniform full-width rows for every card in list mode", () => {
    for (const [count, position, sorted] of [
      [1, 0, false],
      [9, 0, false],
      [9, 1, false],
      [9, 4, true],
    ] as const) {
      expect(getGallerySpan(count, position, sorted, "list")).toBe("col-span-12");
    }
  });

  it("defaults view to grid", () => {
    expect(getGallerySpan(9, 0, false, "grid")).toBe(getGallerySpan(9, 0, false));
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

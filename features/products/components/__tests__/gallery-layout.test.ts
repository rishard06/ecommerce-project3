import { describe, expect, it } from "vitest";

import {
  FIELD_NOTE_SORTED_SPAN,
  getGallerySpan,
  shouldMoveFieldNoteFullWidth,
} from "../gallery-layout";

describe("getGallerySpan", () => {
  it("centres a single result at 8 cols and keeps 4-col standards past position 1", () => {
    expect(getGallerySpan(1, 0, false)).toContain("lg:col-span-8");
    expect(getGallerySpan(9, 4, false)).toContain("lg:col-span-4");
    expect(getGallerySpan(9, 2, true)).toContain("lg:col-span-4");
  });

  it("centres a single result with start 3 and full width below lg", () => {
    expect(getGallerySpan(1, 0, false)).toBe(
      "md:col-span-12 lg:col-span-8 lg:col-start-3",
    );
  });

  it("lays two results out as 6+6", () => {
    expect(getGallerySpan(2, 0, false)).toBe("md:col-span-6 lg:col-span-6");
    expect(getGallerySpan(2, 1, false)).toBe("md:col-span-6 lg:col-span-6");
  });

  it("lays three results out as 4+4+4 at lg and two-up at md", () => {
    for (const position of [0, 1, 2]) {
      expect(getGallerySpan(3, position, false)).toBe(
        "md:col-span-6 lg:col-span-4",
      );
    }
  });

  it("lays four results out as 6+6", () => {
    for (const position of [0, 1, 2, 3]) {
      expect(getGallerySpan(4, position, false)).toBe(
        "md:col-span-6 lg:col-span-6",
      );
    }
  });

  it("uses hero 7 / feature 5 / rest 4 at lg for five or more unsorted results", () => {
    expect(getGallerySpan(5, 0, false)).toBe("md:col-span-12 lg:col-span-7");
    expect(getGallerySpan(9, 1, false)).toBe("md:col-span-6 lg:col-span-5");
    expect(getGallerySpan(9, 2, false)).toBe("md:col-span-6 lg:col-span-4");
    expect(getGallerySpan(9, 8, false)).toBe("md:col-span-6 lg:col-span-4");
  });

  it("gives every card 4 cols at lg when sorted, two-up at md", () => {
    for (const position of [0, 1, 2, 5, 8]) {
      expect(getGallerySpan(9, position, true)).toBe(
        "md:col-span-6 lg:col-span-4",
      );
    }
  });

  it("uses the standard 4-col span for sorted results of any count", () => {
    expect(getGallerySpan(1, 0, true)).toBe("md:col-span-6 lg:col-span-4");
    expect(getGallerySpan(2, 0, true)).toBe("md:col-span-6 lg:col-span-4");
    expect(getGallerySpan(3, 0, true)).toBe("md:col-span-6 lg:col-span-4");
    expect(getGallerySpan(4, 0, true)).toBe("md:col-span-6 lg:col-span-4");
  });
});

describe("shouldMoveFieldNoteFullWidth", () => {
  it("moves the field note to a full-width band only when sorted", () => {
    expect(shouldMoveFieldNoteFullWidth(true)).toBe(true);
    expect(shouldMoveFieldNoteFullWidth(false)).toBe(false);
  });

  it("exposes the full-width field note span", () => {
    expect(FIELD_NOTE_SORTED_SPAN).toBe("md:col-span-12 lg:col-span-12");
  });
});

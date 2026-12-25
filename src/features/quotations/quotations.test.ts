import { describe, expect, it } from "vitest";
import { ALLUSIONS, QUOTATIONS, quotationsFor } from "./quotations";

const PSALMS = 19;
const ISAIAH = 23;
const ROMANS = 45;
const HEBREWS = 58;

describe("the quotations and allusions", () => {
  it("all stand in the New Testament and come from the Old", () => {
    for (const q of [...QUOTATIONS, ...ALLUSIONS]) {
      expect(q.at.book_id).toBeGreaterThanOrEqual(40);
      expect(q.from.length).toBeGreaterThan(0);
      for (const ref of [...q.from, ...q.also]) {
        expect(ref.book_id).toBeGreaterThanOrEqual(1);
        expect(ref.book_id).toBeLessThanOrEqual(39);
      }
    }
  });

  it("finds who quotes Psalm 110:1", () => {
    const at = quotationsFor(PSALMS, 110, 1).map((q) => `${q.at.book_id}:${q.at.chapter}:${q.at.verse_start}`);
    expect(at).toEqual(["40:22:44", "41:12:36", "42:20:42", "44:2:34", "58:1:13"]);
  });

  it("finds a long quotation from any of its verses", () => {
    const [q] = quotationsFor(ROMANS, 3, 11);
    expect(q.at).toEqual({ book_id: ROMANS, chapter: 3, verse_start: 10, verse_end: 12 });
    expect(q.from.map((r) => r.chapter)).toEqual([14, 53]);
    expect(quotationsFor(HEBREWS, 8, 9)).toHaveLength(1);
  });

  it("keeps an allusion apart from a quotation", () => {
    const daniel = quotationsFor(27, 7, 13, "allusions").map((q) => `${q.at.book_id}:${q.at.chapter}:${q.at.verse_start}`);
    expect(daniel).toEqual(expect.arrayContaining(["40:24:30", "66:1:7", "66:1:13", "66:14:14"]));
    expect(quotationsFor(HEBREWS, 1, 5, "allusions")).toEqual([]);
  });

  it("does not find a verse for a passage only likened to it", () => {
    expect(quotationsFor(ISAIAH, 22, 22)).toEqual([]);
    expect(quotationsFor(2, 12, 46)).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { ALLUSIONS, QUOTATIONS, type TieKind } from "./quotations";
import { isOld, layoutRing, TIES } from "./quotationRing";

const PSALMS = 19;
const HEBREWS = 58;
const REVELATION = 66;

for (const [kind, all] of [["quotations", QUOTATIONS], ["allusions", ALLUSIONS]] as const) describe(`the books' ${kind}`, () => {
  const { books, of, pairs, partnersOf } = TIES[kind];

  it("are counted once for a book, from either side", () => {
    const count = (id: number) => books.find((b) => b.bookId === id)?.count;
    expect(count(PSALMS)).toBe(all.filter((q) => q.from.some((r) => r.book_id === PSALMS)).length);
    expect(count(REVELATION)).toBe(all.filter((q) => q.at.book_id === REVELATION).length);
    const inTheNew = books.filter((b) => !isOld(b.bookId)).reduce((sum, b) => sum + b.count, 0);
    expect(inTheNew).toBe(all.length);
  });

  it("agree with those listed for a pair", () => {
    for (const p of pairs) {
      expect(of(p.ot, p.nt)).toHaveLength(p.count);
      expect(of(p.nt, p.ot)).toHaveLength(p.count);
    }
    expect(partnersOf(HEBREWS).find((b) => b.bookId === PSALMS)?.count).toBe(of(PSALMS, HEBREWS).length);
  });

  it("are listed in the order of its own verses", () => {
    const psalms = of(PSALMS).map((q) => Math.min(...q.from.filter((r) => r.book_id === PSALMS).map((r) => r.chapter)));
    expect(psalms).toEqual([...psalms].sort((a, b) => a - b));
  });

  it("have nothing for a book with none", () => {
    expect(of(8)).toEqual([]);
    expect(books.some((b) => b.bookId === 8)).toBe(false);
  });
});

for (const kind of ["quotations", "allusions"] satisfies TieKind[]) describe(`the ring of ${kind}`, () => {
  const { books } = TIES[kind];
  // The least drawn, a narrow pane's, a phone's, and a desk's.
  for (const radius of [66, 109, 137, 236]) {
    const { arcs, ribbons } = layoutRing(TIES[kind], radius);

    it(`never gives the names all the room (${radius}px)`, () => {
      const psalms = arcs.find((a) => a.bookId === PSALMS)!;
      expect((psalms.end - psalms.start) * radius).toBeGreaterThan(15);
    });

    it(`gives every book room for its name, and none another's (${radius}px)`, () => {
      expect(arcs.map((a) => a.bookId)).toEqual(books.map((b) => b.bookId));
      arcs.forEach((a, i) => {
        // More books are alluded to than quoted, so on a small ring each has less.
        expect((a.slot.end - a.slot.start) * radius).toBeGreaterThan(Math.min(12.9, radius * (kind === "allusions" ? 0.068 : 0.087)));
        expect(a.start).toBeGreaterThanOrEqual(a.slot.start);
        expect(a.end).toBeLessThanOrEqual(a.slot.end);
        if (i > 0) expect(a.slot.start).toBeGreaterThanOrEqual(arcs[i - 1].slot.end - 1e-9);
        expect(a.slot.end <= Math.PI).toBe(isOld(a.bookId));
        expect(a.slot.end).toBeLessThan(2 * Math.PI);
      });
    });

    it(`draws a quotation as wide at one end as at the other (${radius}px)`, () => {
      const unit = (ribbons[0].from.end - ribbons[0].from.start) / ribbons[0].count;
      for (const r of ribbons) {
        expect(r.from.end - r.from.start).toBeCloseTo(r.count * unit, 9);
        expect(r.to.end - r.to.start).toBeCloseTo(r.count * unit, 9);
      }
    });

    it(`fills each arc with its ribbons (${radius}px)`, () => {
      for (const a of arcs) {
        const own = ribbons.flatMap((r) => (r.ot === a.bookId ? [r.from] : r.nt === a.bookId ? [r.to] : []));
        expect(Math.min(...own.map((s) => s.start))).toBeCloseTo(a.start, 9);
        expect(Math.max(...own.map((s) => s.end))).toBeCloseTo(a.end, 9);
      }
    });
  }
});

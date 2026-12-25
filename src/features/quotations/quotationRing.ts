import { ALLUSIONS, QUOTATIONS, type Quotation, type TieKind } from "./quotations";

/**
 * The arithmetic of the ring on the Quotations page, for the quotations and for
 * the allusions: which books stand on it, how wide each one's arc is, and where
 * every ribbon meets it. No drawing.
 */

/** The last book of the Old Testament, by id. */
const MALACHI = 39;
export const isOld = (bookId: number) => bookId <= MALACHI;

export interface BookCount {
  bookId: number;
  count: number;
}

export interface Ties {
  /** Every tie a book has, in the order of that book's own verses; with a
   * partner, only those between the two. */
  of(bookId: number, partnerId?: number | null): Quotation[];
  /** How many ties stand between each pair of books. One that names two
   * passages of a book counts once for it; one that names two books counts
   * for each, since either is where the words are found. */
  pairs: readonly { ot: number; nt: number; count: number }[];
  /** The books on the ring, in the Bible's order, with their ties. */
  books: readonly BookCount[];
  /** The books on the other side that a book shares ties with. */
  partnersOf(bookId: number): BookCount[];
}

function tie(all: readonly Quotation[]): Ties {
  const sources = (q: Quotation, id: number) => q.from.filter((r) => r.book_id === id);
  function of(bookId: number, partnerId: number | null = null): Quotation[] {
    if (!isOld(bookId)) return all.filter((q) => q.at.book_id === bookId && (partnerId == null || sources(q, partnerId).length > 0));
    const place = (q: Quotation) => Math.min(...sources(q, bookId).map((r) => r.chapter * 1000 + r.verse_start));
    return all.filter((q) => sources(q, bookId).length > 0 && (partnerId == null || q.at.book_id === partnerId)).sort((a, b) => place(a) - place(b));
  }

  const counts = new Map<string, number>();
  for (const q of all) {
    for (const ot of new Set(q.from.map((r) => r.book_id))) {
      const key = `${ot}:${q.at.book_id}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  const pairs = [...counts].map(([key, count]) => {
    const [ot, nt] = key.split(":").map(Number);
    return { ot, nt, count };
  });

  return {
    of,
    pairs,
    books: [...new Set(pairs.flatMap((p) => [p.ot, p.nt]))].sort((a, b) => a - b).map((bookId) => ({ bookId, count: of(bookId).length })),
    partnersOf(bookId) {
      const old = isOld(bookId);
      return pairs
        .filter((p) => (old ? p.ot : p.nt) === bookId)
        .map((p) => ({ bookId: old ? p.nt : p.ot, count: p.count }))
        .sort((a, b) => a.bookId - b.bookId);
    },
  };
}

export const TIES: Record<TieKind, Ties> = { quotations: tie(QUOTATIONS), allusions: tie(ALLUSIONS) };

/** An angle in radians, clockwise from the top. */
export interface Span {
  start: number;
  end: number;
}
export interface RingArc extends Span {
  bookId: number;
  /** The whole of the ring that is this book's to press: its arc is centred
   * in it, and wider than the arc where the book has few quotations. */
  slot: Span;
}
export interface Ribbon {
  ot: number;
  nt: number;
  count: number;
  /** Where it meets the Old Testament book's arc, and the New's. */
  from: Span;
  to: Span;
}

/** The space left open between the Testaments, top and bottom. */
const BREAK = 0.1;
/** The most of a side that room for names may take. On a small ring they would
 * have it all, and leave the quotations themselves no width. */
const NAMES_SHARE = 0.75;

/** The most angle a quotation can have if every book on a side is to fit:
 * each needs its arc and a gap after it, or room for its name if that is more. */
function anglePerQuotation(totals: number[], room: number, gap: number, least: number): number {
  let low = 0;
  let high = room;
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2;
    if (totals.reduce((sum, n) => sum + Math.max(n * mid + gap, least), 0) > room) high = mid;
    else low = mid;
  }
  return low;
}

/**
 * Lays the ring out for a circle of `radius` pixels: the Old Testament down
 * the right, the New up the left, so the books run round it in order. A
 * quotation is the same width everywhere, at both ends of its ribbon.
 */
export function layoutRing({ books, pairs, partnersOf }: Ties, radius: number, namePx = 13, gapPx = 2): { arcs: RingArc[]; ribbons: Ribbon[] } {
  const gap = gapPx / radius;
  const room = Math.PI - 2 * BREAK;
  const crowd = Math.max(...[true, false].map((old) => books.filter((b) => isOld(b.bookId) === old).length));
  const least = Math.min(namePx / radius, (room * NAMES_SHARE) / crowd);
  const sides = [true, false].map((old) =>
    books.filter((b) => isOld(b.bookId) === old).map(({ bookId }) => ({
      bookId,
      total: partnersOf(bookId).reduce((sum, p) => sum + p.count, 0),
    })),
  );
  const unit = Math.min(...sides.map((side) => anglePerQuotation(side.map((b) => b.total), room, gap, least)));

  const arcs = sides.flatMap((side, i) => {
    const widths = side.map((b) => Math.max(b.total * unit + gap, least));
    const spare = (room - widths.reduce((a, b) => a + b, 0)) / side.length;
    let at = i * Math.PI + BREAK;
    return side.map((b, n): RingArc => {
      const slot = { start: at, end: at + widths[n] + spare };
      at = slot.end;
      const middle = (slot.start + slot.end) / 2;
      const half = (b.total * unit) / 2;
      return { bookId: b.bookId, slot, start: middle - half, end: middle + half };
    });
  });

  // Round each arc clockwise the ribbons go to the last book first, which is
  // the order that keeps two from one book from crossing.
  const ends = new Map<string, Span>();
  for (const arc of arcs) {
    let at = arc.start;
    for (const p of partnersOf(arc.bookId).reverse()) {
      ends.set(`${arc.bookId}:${p.bookId}`, { start: at, end: at + p.count * unit });
      at += p.count * unit;
    }
  }
  const ribbons = pairs.map((p) => ({ ...p, from: ends.get(`${p.ot}:${p.nt}`)!, to: ends.get(`${p.nt}:${p.ot}`)! }));
  return { arcs, ribbons };
}

import { bareGreek } from "../reading/editionDiff";

/**
 * Which words two Greek texts have alike, wherever each has them. An edition
 * of a verse keeps its words in order; a quotation need not ("All day long I
 * have held out My hands" is turned about in Romans 10:21), so stretches are
 * matched longest first, in any order, and not as one line through both.
 */

/** Greek words, with "διατοῦτο" and "διαπαντὸς", as Brenton prints them, in two. */
export const greekWords = (text: string): string[] => text.replace(/([Δδ])ια(τοῦτο|παντὸς|παντός)/g, "$1ιὰ $2").split(/\s+/).filter(Boolean);

/** A word as it is compared: no accents, no elision mark, no nu that comes
 * and goes before a vowel, one spelling of David. */
function plain(word: string): string {
  // The elision mark counts as a letter in Brenton's text (U+02BC).
  const bare = bareGreek(word).replace(/\u02bc/g, "").replace(/^δα(?:β|υε)ιδ$/, "δαυιδ").replace(/^ουτωσ$/, "ουτω");
  return bare.length > 3 ? bare.replace(/([ει])ν$/, "$1") : bare;
}

/** Long enough that meeting it alone is no accident, as an article's is. */
const TELLING = 5;

/** The indexes in `a` and in `b` of the words they have alike. */
export function alikeWords(a: string[], b: string[]): { a: Set<number>; b: Set<number> } {
  const x = a.map(plain);
  const y = b.map(plain);
  /** Index in b of the word each word of a is matched to. */
  const to = new Map<number, number>();
  const taken = new Set<number>();
  const free = (i: number, j: number) => i < x.length && j < y.length && x[i] !== "" && x[i] === y[j] && !to.has(i) && !taken.has(j);

  for (;;) {
    let best = { i: 0, j: 0, length: 0 };
    for (let i = 0; i < x.length; i++) {
      for (let j = 0; j < y.length; j++) {
        let length = 0;
        while (free(i + length, j + length)) length++;
        if (length > best.length && (length > 1 || x[i].length >= TELLING)) best = { i, j, length };
      }
    }
    if (best.length === 0) break;
    for (let k = 0; k < best.length; k++) {
      to.set(best.i + k, best.j + k);
      taken.add(best.j + k);
    }
  }

  // A small word standing alone counts when it stands between the same matches in both.
  for (let i = 0; i < x.length; i++) {
    if (to.has(i)) continue;
    let before = i - 1;
    while (before >= 0 && !to.has(before)) before--;
    let after = i + 1;
    while (after < x.length && !to.has(after)) after++;
    if (before < 0 || after === x.length) continue;
    for (let j = to.get(before)! + 1; j < to.get(after)!; j++) {
      if (!free(i, j)) continue;
      to.set(i, j);
      taken.add(j);
      break;
    }
  }
  return { a: new Set(to.keys()), b: taken };
}

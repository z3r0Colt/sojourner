import type { PassageRef } from "../../api/types";
import { refKey } from "../../lib/passage";
import alluded from "./allusions.json";
import rows from "./quotations.json";
import greek from "./septuagint.json";

/**
 * Where the New Testament quotes the Old. The list is built from the Berean
 * Standard Bible's footnotes by tools/build-quotations.mjs, which says what
 * counts as a quotation. Allusions are apart, in ALLUSIONS below: a book like
 * Revelation seldom quotes and alludes everywhere, so say which is counted.
 */
export interface Quotation {
  /** The verses in the New Testament. */
  at: PassageRef;
  /** The passages quoted: more than one where they share the words, as the
   * commandments do in Exodus and Deuteronomy. */
  from: PassageRef[];
  /** Passages the BSB adds as like it, not as quoted. */
  also: PassageRef[];
  /** The BSB points to the Septuagint for this one. */
  lxx: boolean;
  /** The King James and the Greek text behind it have this one; many
   * modern translations leave it out or bracket it. Label it where shown. */
  kjv: boolean;
}

/** The app's `osis_code`s in order, so that a book's id is its place + 1. */
const OSIS =
  "Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev".split(
    " ",
  );

/** "Rom.3.10-12" as a passage. */
function parse(text: string): PassageRef {
  const [osis, chapter, verses] = text.split(".");
  const [first, last = first] = verses.split("-").map(Number);
  return { book_id: OSIS.indexOf(osis) + 1, chapter: Number(chapter), verse_start: first, verse_end: last };
}

export const QUOTATIONS: readonly Quotation[] = (rows as { at: string; from: string[]; also?: string[]; lxx?: boolean; kjv?: boolean }[]).map((row) => ({
  at: parse(row.at),
  from: row.from.map(parse),
  also: (row.also ?? []).map(parse),
  lxx: row.lxx ?? false,
  kjv: row.kjv ?? false,
}));

/** What the New Testament does with the Old's words. */
export type TieKind = "quotations" | "allusions";

/**
 * Where the New Testament takes up the Old's words without quoting them, a
 * verse to a row: Westcott and Hort's list of 1882, less what is in
 * QUOTATIONS (tools/build-allusions.mjs, which says what else it leaves out).
 */
export const ALLUSIONS: readonly Quotation[] = alluded.map((row) => ({ at: parse(row.at), from: row.from.map(parse), also: [], lxx: false, kjv: false }));

const holds = (ref: PassageRef, bookId: number, chapter: number, verse: number) =>
  ref.book_id === bookId && ref.chapter === chapter && ref.verse_start <= verse && verse <= ref.verse_end;

export interface SeptuagintPassage {
  text: string;
  /** Brenton's translation of it (1851). */
  english: string;
  /** Its place in the Septuagint, where that is numbered otherwise. */
  at: PassageRef | null;
}

const SEPTUAGINT: ReadonlyMap<string, SeptuagintPassage> = new Map(
  Object.entries(greek as Record<string, { at?: string; text: string; english: string }>).map(([ref, p]) => [refKey(parse(ref)), { text: p.text, english: p.english, at: p.at ? parse(p.at) : null }]),
);

/** The Greek Old Testament's words for a passage quoted, with their English: only for those of a
 * quotation marked `lxx` (tools/build-septuagint.mjs). */
export const septuagintFor = (ref: PassageRef): SeptuagintPassage | null => SEPTUAGINT.get(refKey(ref)) ?? null;

/** The quotations a verse is part of, from either side: those it makes, for
 * a verse of the New Testament, and those made of it, for one of the Old. Or
 * its allusions, in the same way. */
export function quotationsFor(bookId: number, chapter: number, verse: number, kind: TieKind = "quotations"): Quotation[] {
  return (kind === "allusions" ? ALLUSIONS : QUOTATIONS).filter((q) => [q.at, ...q.from].some((ref) => holds(ref, bookId, chapter, verse)));
}

import { useBooks, usePassages } from "../../api/queries";
import { formatRef, joinVerses, refKey } from "../../lib/passage";
import { refAttrs } from "../../lib/refAttr";
import { openPassage, targetFor } from "../../workspace/openContent";
import type { PassageRef } from "../../api/types";
import { PassageRow } from "../reading/PassageRow";
import { quotationsFor, type Quotation } from "./quotations";

/** The passages at the other end of a verse's quotations: what a verse of
 * the New Testament quotes, or where one of the Old is quoted. */
function rowsFor(quotations: Quotation[], quotes: boolean): { passage: PassageRef; kjv: boolean }[] {
  return quotations.flatMap((q) => (quotes ? q.from : [q.at]).map((passage) => ({ passage, kjv: q.kjv })));
}

/**
 * The quotations a verse makes ("Quotes from") or that are made of it
 * ("Quoted in"), at the head of the Cross references pane, with the words of
 * each in the reader's translation: on a phone there is no hover to preview
 * them by. Draws nothing for a verse with neither.
 */
export function QuotationsForVerse({ bookId, chapter, verse, testament }: { bookId: number; chapter: number; verse: number; testament: "OT" | "NT" }) {
  const { data: books } = useBooks();
  const quotations = quotationsFor(bookId, chapter, verse);
  const quotes = testament === "NT";
  const rows = rowsFor(quotations, quotes);
  const also = quotes ? quotations.flatMap((q) => q.also) : [];
  const { data, byKey } = usePassages(rows.map((r) => r.passage));
  if (rows.length === 0) return null;

  return (
    <section aria-labelledby="quotations-heading" className="mb-2 border-b border-line pb-2">
      <h3 id="quotations-heading" className="px-2 pb-1 pt-1 text-xs font-semibold uppercase tracking-wide text-ink-3">
        {quotes ? "Quotes from" : "Quoted in"}
      </h3>
      <ul className="space-y-0.5">
        {rows.map(({ passage, kjv }) => {
          const text = joinVerses(byKey.get(refKey(passage))?.verses, passage.verse_start, passage.verse_end);
          return (
            <PassageRow key={refKey(passage)} passage={passage}>
              {text ? (
                <span className="mt-0.5 line-clamp-5 text-ink-2">{text}</span>
              ) : (
                data && <span className="mt-0.5 block text-ink-3">Not in the translation you are reading.</span>
              )}
              {kjv && <span className="mt-0.5 block text-xs text-ink-3">In the King James and its Greek text</span>}
            </PassageRow>
          );
        })}
      </ul>
      {also.length > 0 && (
        <p className="px-2 pt-1 text-xs text-ink-3">
          Compare{" "}
          {also.map((ref, i) => (
            <span key={refKey(ref)}>
              {i > 0 && ", "}
              <button
                type="button"
                className="text-accent hover:underline"
                onClick={(e) => openPassage({ bookId: ref.book_id, chapter: ref.chapter, verse: ref.verse_start }, { target: targetFor(e) })}
                onAuxClick={(e) => e.button === 1 && openPassage({ bookId: ref.book_id, chapter: ref.chapter, verse: ref.verse_start }, { target: "new" })}
                {...refAttrs(ref)}
              >
                {formatRef(books, ref)}
              </button>
            </span>
          ))}
        </p>
      )}
    </section>
  );
}

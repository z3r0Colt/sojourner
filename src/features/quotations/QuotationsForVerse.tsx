import { Fragment } from "react";
import { useBooks, usePassages } from "../../api/queries";
import { bookName, formatRef, refKey } from "../../lib/passage";
import { refAttrs } from "../../lib/refAttr";
import { openContent, openPassage, targetFor } from "../../workspace/openContent";
import type { PassageRef } from "../../api/types";
import { PassageRow } from "../reading/PassageRow";
import { GreekComparison } from "./GreekComparison";
import { QuotedText } from "./QuotedText";
import { quotationsFor, type Quotation, type TieKind } from "./quotations";

/** The passages at the other end of a verse's quotations: what a verse of
 * the New Testament quotes, or where one of the Old is quoted. */
const passagesOf = (q: Quotation, quotes: boolean): PassageRef[] => (quotes ? q.from : [q.at]);

const HEADINGS: Record<TieKind, { ofNew: string; ofOld: string }> = {
  quotations: { ofNew: "Quotes from", ofOld: "Quoted in" },
  allusions: { ofNew: "Alludes to", ofOld: "Alluded to in" },
};

/**
 * The quotations a verse makes ("Quotes from") or that are made of it
 * ("Quoted in"), or its allusions in the same way, at the head of the Cross
 * references pane, with the words of each in the reader's translation: on a
 * phone there is no hover to preview them by. Draws nothing for a verse with
 * neither.
 */
export function QuotationsForVerse({
  kind = "quotations",
  bookId,
  chapter,
  verse,
  testament,
}: {
  kind?: TieKind;
  bookId: number;
  chapter: number;
  verse: number;
  testament: "OT" | "NT";
}) {
  const { data: books } = useBooks();
  const quotations = quotationsFor(bookId, chapter, verse, kind);
  const quotes = testament === "NT";
  const also = quotes ? quotations.flatMap((q) => q.also) : [];
  const { data, byKey } = usePassages(quotations.flatMap((q) => passagesOf(q, quotes)));
  if (quotations.length === 0) return null;
  const heading = `${kind}-heading`;

  return (
    <section aria-labelledby={heading} className="mb-2 border-b border-line pb-2">
      <div className="flex items-baseline justify-between gap-2 px-2 pb-1 pt-1">
        <h3 id={heading} className="text-xs font-semibold uppercase tracking-wide text-ink-3">
          {quotes ? HEADINGS[kind].ofNew : HEADINGS[kind].ofOld}
        </h3>
        {/* A page opened from a study pane goes beside it, not over it. */}
        <button
          type="button"
          className="text-xs text-accent hover:underline"
          onClick={(e) => openContent("quotations", { bookId, ...(kind === "allusions" && { allusions: true }) }, { target: targetFor(e, "new") })}
        >
          All {quotes ? "in" : "of"} {bookName(books, bookId)}
        </button>
      </div>
      <ul className="space-y-0.5">
        {quotations.map((q) => (
          <Fragment key={[q.at, ...q.from].map(refKey).join("|")}>
            {passagesOf(q, quotes).map((passage) => (
              <PassageRow key={refKey(passage)} passage={passage}>
                {/* The label is the New Testament verse's: under an Old Testament
                    passage it would read as that passage's. */}
                <QuotedText passage={passage} text={byKey.get(refKey(passage))} loaded={data != null} kjv={q.kjv && !quotes} clamp />
              </PassageRow>
            ))}
            {q.kjv && quotes && <li className="px-2 pb-1 text-xs text-ink-3">The quotation is in the King James and its Greek text</li>}
            {q.lxx && (
              <li>
                <GreekComparison quotation={q} />
              </li>
            )}
          </Fragment>
        ))}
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

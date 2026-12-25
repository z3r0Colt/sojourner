import { useMemo, useRef } from "react";
import { X } from "lucide-react";
import { useBooks, usePassages } from "../../api/queries";
import { Button } from "../../components/ui/Button";
import { cx, sectionLabelClass } from "../../components/ui/classes";
import { Page } from "../../components/ui/Page";
import { bookName, refKey } from "../../lib/passage";
import { openContent } from "../../workspace/openContent";
import { usePane, usePaneParams } from "../../workspace/PaneContext";
import { PassageRow } from "../reading/PassageRow";
import { GreekComparison } from "./GreekComparison";
import { between, QuotationRing } from "./QuotationRing";
import { isOld, partnersOf, quotationsOf, RING_BOOKS, type BookCount } from "./quotationRing";
import { QuotedText } from "./QuotedText";

/** Pixels of pane at which the books stand beside the ring, not under it. */
const BESIDE = 820;
/** ...and at which a quotation's two passages stand side by side. */
const SIDE_BY_SIDE = 560;

/** A ring smaller than this says nothing the list does not say better. */
const SMALLEST = 200;

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/**
 * Where the New Testament quotes the Old, book by book: a ring of the books
 * with a ribbon for each pair that share quotations, the same books as a
 * list, and under them the passages themselves, the Old beside the New.
 */
export function QuotationsView() {
  const { id: paneId, width } = usePane();
  const [{ bookId, partnerId }] = usePaneParams("quotations");
  const { data: books } = useBooks();
  const top = useRef<HTMLDivElement>(null);

  const beside = width >= BESIDE;
  // The page's own margins are 24px a side.
  const size = Math.round(beside ? Math.min((Math.min(width, 1024) - 48) * 0.55, 540) : Math.min(width - 48, 540));
  const nameOf = (id: number) => bookName(books, id);
  const shortNameOf = (id: number) => books?.find((b) => b.id === id)?.short_name ?? "";

  // Through the pane's history, so Back returns to the ring as it was.
  function pick(book: number | null, partner: number | null) {
    openContent("quotations", { bookId: book, partnerId: partner }, { target: paneId });
    // The passages come in under the ring; from far down one list, start the next at its head.
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: "start" });
  }
  // The same book again lets it go.
  const choose = (book: number, partner: number | null) => (book === bookId && partner === partnerId ? pick(null, null) : pick(book, partner));

  return (
    <Page wide title="Quotations" lead="Where the New Testament quotes the Old. Choose a book, or a ribbon between two.">
      <div className={cx(beside ? "flex items-start gap-8" : "space-y-5")}>
        {size >= SMALLEST && (
          <QuotationRing size={size} selected={bookId} partner={partnerId} nameOf={nameOf} shortNameOf={shortNameOf} onPick={choose} />
        )}
        <div ref={top} className="min-w-0 flex-1 scroll-mt-4 space-y-4">
          {bookId == null ? (
            <>
              <BookList label="Old Testament, quoted" books={RING_BOOKS.filter((b) => isOld(b.bookId))} hue="bg-group-a" nameOf={nameOf} onPick={(id) => pick(id, null)} />
              <BookList label="New Testament, quoting" books={RING_BOOKS.filter((b) => !isOld(b.bookId))} hue="bg-group-c" nameOf={nameOf} onPick={(id) => pick(id, null)} />
            </>
          ) : (
            <Chosen bookId={bookId} partnerId={partnerId} nameOf={nameOf} onPartner={(id) => pick(bookId, id)} onClear={() => pick(null, null)} />
          )}
          <p className="text-xs leading-relaxed text-ink-3">
            These are quotations only, as the Berean Standard Bible's footnotes mark them. Allusions are not counted, so a book like Revelation, which seldom
            quotes the Old Testament and echoes it on nearly every page, has far closer ties to it than are drawn here.
          </p>
        </div>
      </div>
      {bookId != null && <Passages bookId={bookId} partnerId={partnerId} sideBySide={width >= SIDE_BY_SIDE} />}
    </Page>
  );
}

function BookChip({ book, name, hue, pressed, onClick }: { book: BookCount; name: string; hue: string; pressed?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cx(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-sm",
        pressed ? "border-accent bg-accent-soft text-accent" : "border-line bg-surface text-ink hover:bg-hover",
      )}
    >
      <span className={cx("h-2 w-2 rounded-sm", hue)} aria-hidden="true" />
      {name}
      <span className={cx("text-xs tabular-nums", pressed ? "text-accent" : "text-ink-3")}>{book.count}</span>
    </button>
  );
}

function BookList({
  label,
  books,
  hue,
  selected,
  nameOf,
  onPick,
}: {
  label: string;
  books: readonly BookCount[];
  hue: string;
  selected?: number | null;
  nameOf: (id: number) => string;
  onPick: (id: number) => void;
}) {
  return (
    <section aria-label={label}>
      <h2 className={cx(sectionLabelClass, "mb-1.5")}>{label}</h2>
      <div className="flex flex-wrap gap-1.5">
        {books.map((b) => (
          <BookChip key={b.bookId} book={b} name={nameOf(b.bookId)} hue={hue} pressed={selected === undefined ? undefined : selected === b.bookId} onClick={() => onPick(b.bookId)} />
        ))}
      </div>
    </section>
  );
}

/** The book chosen, and the books at the other end of its ribbons. */
function Chosen({
  bookId,
  partnerId,
  nameOf,
  onPartner,
  onClear,
}: {
  bookId: number;
  partnerId: number | null;
  nameOf: (id: number) => string;
  onPartner: (id: number | null) => void;
  onClear: () => void;
}) {
  const old = isOld(bookId);
  const partners = partnersOf(bookId);
  const total = quotationsOf(bookId).length;
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div aria-live="polite">
          <h2 className="text-lg font-semibold text-ink">{nameOf(bookId)}</h2>
          <p className="text-sm text-ink-3">
            {total === 0
              ? old
                ? "The New Testament does not quote this book outright."
                : "This book does not quote the Old Testament outright."
              : old
                ? `Quoted ${count(total, "time")}, in ${count(partners.length, "book")}`
                : `${count(total, "quotation")}, from ${count(partners.length, "book")}`}
          </p>
        </div>
        <Button size="sm" variant="ghost" icon={X} onClick={onClear}>
          All books
        </Button>
      </div>
      {partners.length > 0 && (
        <BookList
          label={old ? "Quoted in" : "Quotes from"}
          books={partners}
          hue={old ? "bg-group-c" : "bg-group-a"}
          selected={partnerId}
          nameOf={nameOf}
          // The one chosen, pressed again, gives back all of them.
          onPick={(id) => onPartner(id === partnerId ? null : id)}
        />
      )}
    </>
  );
}

/** Every quotation of the book chosen, or between the two, each with the
 * passage quoted beside the verse that quotes it. */
function Passages({ bookId, partnerId, sideBySide }: { bookId: number; partnerId: number | null; sideBySide: boolean }) {
  const { data: books } = useBooks();
  const quotations = useMemo(() => quotationsOf(bookId, partnerId), [bookId, partnerId]);
  const refs = useMemo(() => [...new Map(quotations.flatMap((q) => [...q.from, q.at]).map((r) => [refKey(r), r])).values()], [quotations]);
  const { data, byKey } = usePassages(refs);
  if (quotations.length === 0) return null;
  const columns = sideBySide ? "grid grid-cols-2 gap-x-4" : "";

  return (
    <section className="mt-6" aria-labelledby="passages-heading">
      <h2 id="passages-heading" className="px-2 text-base font-semibold text-ink">
        {partnerId == null ? `Every quotation ${isOld(bookId) ? "of" : "in"} ${bookName(books, bookId)}` : between(bookId, partnerId, (id) => bookName(books, id))}
      </h2>
      {sideBySide && (
        <div className={cx(columns, "border-b border-line px-2 pb-1 pt-3", sectionLabelClass)} aria-hidden="true">
          <span>Old Testament</span>
          <span className="pl-2">New Testament</span>
        </div>
      )}
      <ol className="divide-y divide-line text-sm">
        {quotations.map((q) => (
          <li key={[q.at, ...q.from].map(refKey).join("|")} className={cx(columns, "py-2")}>
            <ul className="space-y-0.5" aria-label="Old Testament">
              {q.from.map((ref) => (
                <PassageRow key={refKey(ref)} passage={ref}>
                  <QuotedText passage={ref} text={byKey.get(refKey(ref))} loaded={data != null} />
                </PassageRow>
              ))}
            </ul>
            <ul aria-label="New Testament" className={sideBySide ? "" : "ml-3 border-l-2 border-line-2 pl-1"}>
              <PassageRow passage={q.at}>
                <QuotedText passage={q.at} text={byKey.get(refKey(q.at))} loaded={data != null} kjv={q.kjv} />
              </PassageRow>
            </ul>
            {q.lxx && (
              <div className={sideBySide ? "col-span-2" : ""}>
                <GreekComparison quotation={q} sideBySide={sideBySide} />
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

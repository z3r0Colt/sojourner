import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useBooks, usePassagesIn, useTranslations } from "../../api/queries";
import type { PassageRef } from "../../api/types";
import { cx, linkClass, sectionLabelClass, selectSmClass } from "../../components/ui/classes";
import { formatRef, joinVerses, refKey } from "../../lib/passage";
import { useReadingTypography } from "../../state/uiStore";
import { alikeWords, greekWords } from "./alikeWords";
import { septuagintFor, type Quotation } from "./quotations";

/** The Greek New Testaments the app ships, the one behind the King James
 * first, as in comparing editions. */
const EDITIONS = ["TR", "BYZ", "SBLGNT", "WH", "TREG"];

/**
 * Behind a button: the Septuagint's Greek for the passage quoted, beside the
 * Greek of the New Testament that quotes it, with the words the two have
 * alike marked and Brenton's English under the Septuagint's. Only for a quotation the BSB sends to the Septuagint
 * (`quotation.lxx`), which is one whose words are not quite the Hebrew's.
 */
export function GreekComparison({ quotation, sideBySide = false }: { quotation: Quotation; sideBySide?: boolean }) {
  const { data: books } = useBooks();
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronDown : ChevronRight;
  return (
    <div className="px-2 pb-1.5">
      <button
        type="button"
        aria-expanded={open}
        aria-label={`Compare the Septuagint with ${formatRef(books, quotation.at)}`}
        onClick={() => setOpen(!open)}
        className={cx(linkClass, "inline-flex items-center gap-1 py-1 text-xs")}
      >
        <Chevron className="h-3.5 w-3.5" aria-hidden="true" />
        Compare the Septuagint
      </button>
      {open && <Comparison quotation={quotation} sideBySide={sideBySide} />}
    </div>
  );
}

function Comparison({ quotation, sideBySide }: { quotation: Quotation; sideBySide: boolean }) {
  const { data: books } = useBooks();
  const { data: translations } = useTranslations();
  const editions = EDITIONS.flatMap((code) => translations?.find((t) => t.code === code) ?? []);
  const [picked, setPicked] = useState<number | null>(null);
  const edition = editions.find((t) => t.id === picked) ?? editions[0];
  const { data, byKey } = usePassagesIn(edition?.id ?? null, [quotation.at]);

  const words = joinVerses(byKey.get(refKey(quotation.at))?.verses, quotation.at.verse_start, quotation.at.verse_end) ?? "";
  const { quoting, sources } = useMemo(() => {
    const quoting = greekWords(words);
    const sources = quotation.from.flatMap((ref) => {
      const greek = septuagintFor(ref);
      if (!greek) return [];
      const old = greekWords(greek.text);
      return [{ ref, at: greek.at, english: greek.english, words: old, alike: alikeWords(old, quoting) }];
    });
    return { quoting, sources };
  }, [words, quotation]);
  const alike = new Set(sources.flatMap((s) => [...s.alike.b]));

  return (
    <div className="mb-1 rounded-md border border-line bg-surface p-3">
      <div className={sideBySide ? "grid grid-cols-2 gap-x-6" : "space-y-4"}>
        <div className="space-y-4">
          {sources.map((s) => (
            <GreekText key={refKey(s.ref)} label="Septuagint" words={s.words} alike={s.alike.a} place={s.at ?? s.ref}>
              <p className={cx(sectionLabelClass, "mt-3")}>Brenton's English</p>
              <p className="mt-0.5 text-sm leading-relaxed text-ink-2">{s.english}</p>
              {s.at && <p className="mt-1 text-xs text-ink-3">{formatRef(books, s.ref)} in English Bibles. The Septuagint numbers it otherwise.</p>}
            </GreekText>
          ))}
        </div>
        <GreekText label="New Testament" words={quoting} alike={alike} place={quotation.at}>
          {data && quoting.length === 0 && <p className="mt-1 text-sm text-ink-3">Not in this edition of the Greek.</p>}
          {editions.length > 0 && (
            <select className={cx(selectSmClass, "mt-2 max-w-full")} aria-label="Greek New Testament" value={edition?.id} onChange={(e) => setPicked(Number(e.target.value))}>
              {editions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
        </GreekText>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-3" aria-live="polite">
        {quoting.length > 0 && (
          <>
            <span className="font-semibold text-ink-2">{alike.size}</span> {alike.size === 1 ? "word" : "words"} of the New Testament's Greek, marked above,{" "}
            {alike.size === 1 ? "stands" : "stand"} in the Septuagint too.{" "}
          </>
        )}
        The Septuagint is the Old Testament put into Greek before Christ came. This is the text Brenton printed in 1851, with his own translation. Accents and points are not compared, and a word with
        another ending is not marked.
      </p>
    </div>
  );
}

function GreekText({ label, place, words, alike, children }: { label: string; place: PassageRef; words: string[]; alike: Set<number>; children?: React.ReactNode }) {
  const { data: books } = useBooks();
  const typography = useReadingTypography(0.9);
  // Words marked side by side are one mark, not a row of them.
  const runs: { text: string; marked: boolean }[] = [];
  words.forEach((word, i) => {
    const last = runs[runs.length - 1];
    if (last && last.marked === alike.has(i)) last.text += ` ${word}`;
    else runs.push({ text: word, marked: alike.has(i) });
  });
  return (
    <div className="min-w-0">
      <p className={sectionLabelClass}>{label}</p>
      <p className="text-sm text-ink">{formatRef(books, place)}</p>
      <p className="reading-font text-original mt-1 text-ink-2" lang="grc" style={typography}>
        {runs.map((run, i) => (
          <span key={i}>
            {i > 0 && " "}
            {run.marked ? (
              <mark className="rounded bg-accent-soft box-decoration-clone px-0.5 text-ink underline decoration-accent/50 underline-offset-4">{run.text}</mark>
            ) : (
              run.text
            )}
          </span>
        ))}
      </p>
      {children}
    </div>
  );
}

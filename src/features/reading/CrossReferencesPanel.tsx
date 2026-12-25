import { useCrossReferences } from "../../api/queries";
import type { Book } from "../../api/types";
import { EmptyState } from "../../components/ui/EmptyState";
import { toPassageRef } from "../../lib/passage";
import { Link2 } from "lucide-react";
import { QuotationsForVerse } from "../quotations/QuotationsForVerse";
import { quotationsFor, type TieKind } from "../quotations/quotations";
import { PassageRow } from "./PassageRow";

const KINDS: TieKind[] = ["quotations", "allusions"];

export function CrossReferencesPanel({ book, chapter, activeVerse }: { book: Book; chapter: number; activeVerse: number | null }) {
  const { data: refs } = useCrossReferences(book.id, chapter, activeVerse);
  const tied = activeVerse != null && KINDS.some((kind) => quotationsFor(book.id, chapter, activeVerse, kind).length > 0);

  return (
    <div className="flex h-full w-full flex-col">
      <div className="border-b border-line px-3 py-2 text-xs text-ink-3">
        {activeVerse ? `Cross references for ${book.name} ${chapter}:${activeVerse}` : "Cross references"}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2 text-sm">
        {activeVerse == null && (
          <EmptyState compact icon={Link2} title="Click a verse to see its cross references" description="The verse number on the left of each line is a handy target." />
        )}
        {activeVerse != null &&
          KINDS.map((kind) => <QuotationsForVerse key={kind} kind={kind} bookId={book.id} chapter={chapter} verse={activeVerse} testament={book.testament} />)}
        {activeVerse != null && refs && refs.length === 0 && <EmptyState compact title="No cross references for this verse" />}
        {/* Named only under the quotations or allusions, so that it does not read as more of them. */}
        {tied && refs && refs.length > 0 && (
          <h3 className="px-2 pb-1 pt-1 text-xs font-semibold uppercase tracking-wide text-ink-3">All cross references</h3>
        )}
        <ul className="space-y-0.5">
          {refs?.map((r, i) => (
            <PassageRow
              key={i}
              passage={toPassageRef(r.to_book_id, r.to_chapter, r.to_verse_start, r.to_verse_end)}
              aside={<span className="ml-2 shrink-0 text-xs text-ink-4">{r.votes} votes</span>}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}

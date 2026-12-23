import type { ReactNode } from "react";
import { useBooks } from "../../api/queries";
import type { PassageRef } from "../../api/types";
import { formatRef } from "../../lib/passage";
import { refAttrs } from "../../lib/refAttr";
import { openPassage, targetFor } from "../../workspace/openContent";
import { SendToSermonButton } from "../sermons/StudyActions";
import { crossrefRef } from "../sermons/sourceIdentity";

/** One passage in the Cross references pane: a click opens it, a hover
 * previews it, and the sermon button sends it. `aside` stands at the row's
 * end; `children` go under the reference, inside the button. */
export function PassageRow({ passage, aside, children }: { passage: PassageRef; aside?: ReactNode; children?: ReactNode }) {
  const { data: books } = useBooks();
  const name = formatRef(books, passage);
  const place = { bookId: passage.book_id, chapter: passage.chapter, verse: passage.verse_start };
  return (
    <li className="group flex items-center gap-1">
      <button
        type="button"
        className="min-w-0 flex-1 rounded-md px-2 py-1.5 text-left hover:bg-hover"
        onClick={(e) => openPassage(place, { target: targetFor(e) })}
        onAuxClick={(e) => e.button === 1 && openPassage(place, { target: "new" })}
        {...refAttrs(passage)}
      >
        <span className="flex items-baseline justify-between">
          <span className="text-ink">{name}</span>
          {aside}
        </span>
        {children}
      </button>
      <SendToSermonButton
        label={`Send ${name} to the sermon`}
        item={() => ({
          kind: "passage",
          refId: crossrefRef(passage.book_id, passage.chapter, passage.verse_start, passage.verse_end),
          label: name,
          excerpt: null,
          passage,
        })}
      />
    </li>
  );
}

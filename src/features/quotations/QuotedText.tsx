import { cx } from "../../components/ui/classes";
import { joinVerses } from "../../lib/passage";
import type { Passage, PassageRef } from "../../api/types";

/** What stands under a quotation's reference: its words in the reader's
 * translation, or that the translation lacks them, and the King James label.
 * `loaded` is whether the words have come, so nothing is said too soon. */
export function QuotedText({ passage, text, loaded, kjv, clamp }: { passage: PassageRef; text: Passage | undefined; loaded: boolean; kjv?: boolean; clamp?: boolean }) {
  const words = joinVerses(text?.verses, passage.verse_start, passage.verse_end);
  return (
    <>
      {words ? (
        <span className={cx("mt-0.5 text-ink-2", clamp ? "line-clamp-5" : "block")}>{words}</span>
      ) : (
        loaded && <span className="mt-0.5 block text-ink-3">Not in the translation you are reading.</span>
      )}
      {kjv && <span className="mt-0.5 block text-xs text-ink-3">In the King James and its Greek text</span>}
    </>
  );
}

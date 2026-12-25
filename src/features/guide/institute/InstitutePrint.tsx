import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { AssessmentProgress, GuideState, LessonProgress } from "../course";
import { usePrintWhen } from "../GuidePrint";
import { Blocks, Runs, plainText, type Links } from "./Blocks";
import { assessmentResult, INSTITUTE, ITEMS, itemLabel, itemStarted, loadChunk, type Item } from "./data";
import type { Assessment, Block, Exam, Module, ReadingLesson } from "./types";

/**
 * The Institute on paper, mounted only for the print pass (as GuidePrint's
 * sheets are): a lesson to read away from the screen, an assessment with
 * the student's answers for an elder (or blank, or with the key, for a
 * leader), and the notebook of everything written so far.
 */

const PRINT: Links = { print: true };
const page: React.CSSProperties = { fontFamily: "Georgia, serif", padding: "0.5in", color: "#000", fontSize: "11pt", lineHeight: 1.4 };
const h1: React.CSSProperties = { fontSize: "20pt", margin: "0 0 2pt" };
const sub: React.CSSProperties = { fontSize: "10pt", margin: "0 0 8pt", color: "#444" };
const h2: React.CSSProperties = {
  fontSize: "11pt",
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  margin: "14pt 0 6pt",
  borderBottom: "1px solid #999",
  paddingBottom: "2pt",
  breakAfter: "avoid",
};
const answerStyle: React.CSSProperties = { margin: "3pt 0 8pt 14pt", whiteSpace: "pre-line", fontStyle: "italic" };
const muted: React.CSSProperties = { color: "#555" };

function Lines({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} style={{ borderBottom: "1px solid #bbb", height: "20pt" }} />
      ))}
    </>
  );
}

function Sheet({ children }: { children: React.ReactNode }) {
  return createPortal(
    <div className="print-root print-only" aria-hidden="true">
      <div style={page}>{children}</div>
    </div>,
    document.body,
  );
}

function Answer({ text, lines = 4 }: { text: string | undefined; lines?: number }) {
  return text?.trim() ? <p style={answerStyle}>{text.trim()}</p> : <Lines count={lines} />;
}

function PrintBlocks({ blocks }: { blocks: Block[] }) {
  return <Blocks blocks={blocks} links={PRINT} />;
}

// ---------------------------------------------------------------------------

export function LessonSheet({ item, lesson, progress, onDone }: { item: Item; lesson: ReadingLesson; progress: LessonProgress | undefined; onDone: () => void }) {
  usePrintWhen(true, onDone);
  return (
    <Sheet>
      <h1 style={h1}>{lesson.title}</h1>
      <p style={sub}>
        {INSTITUTE.title} · {itemLabel(item)}
      </p>
      <PrintBlocks blocks={lesson.lead} />
      {lesson.parts.map((part) => (
        <section key={part.key}>
          <h2 style={h2}>{part.title}</h2>
          {part.key === "review" ? (
            <ReviewPrint lesson={lesson} blocks={part.blocks} progress={progress} />
          ) : (
            <Blocks
              blocks={part.blocks}
              links={PRINT}
              after={(b) => (b.t === "p" && b.turn ? <Answer text={progress?.answers[b.turn]} lines={4} /> : null)}
            />
          )}
        </section>
      ))}
    </Sheet>
  );
}

function ReviewPrint({ blocks, progress }: { lesson: ReadingLesson; blocks: Block[]; progress: LessonProgress | undefined }) {
  return (
    <>
      {blocks.map((b, bi) =>
        b.t === "ol" ? (
          <div key={bi}>
            {b.items.map((it, i) => (
              <div key={i} style={{ breakInside: "avoid", margin: "0 0 6pt" }}>
                <p style={{ margin: "6pt 0 0" }}>
                  {i + 1}. <Runs runs={it.c} links={PRINT} />
                </p>
                <Answer text={progress?.answers[`review-${i + 1}`]} lines={4} />
              </div>
            ))}
          </div>
        ) : (
          <PrintBlocks key={bi} blocks={[b]} />
        ),
      )}
    </>
  );
}

// ---------------------------------------------------------------------------

const LETTERS = "ABCD";

/** `answers`: the student's, with the key and guides, for an elder.
 * `blank`: the questions with room to write. `key`: the key and the
 * guides alone. */
export function AssessmentSheet({
  item,
  assessment: a,
  progress,
  mode,
  onDone,
}: {
  item: Item;
  assessment: Assessment;
  progress: AssessmentProgress | undefined;
  mode: "answers" | "blank" | "key";
  onDone: () => void;
}) {
  usePrintWhen(true, onDone);
  return (
    <Sheet>
      <AssessmentBody item={item} a={a} progress={progress} mode={mode} />
    </Sheet>
  );
}

function AssessmentBody({ item, a, progress, mode }: { item: Item; a: Assessment; progress: AssessmentProgress | undefined; mode: "answers" | "blank" | "key" }) {
  const result = assessmentResult(a, progress);
  const showKey = mode !== "blank";
  const showMine = mode === "answers";
  return (
    <>
      <h1 style={h1}>{a.title}</h1>
      <p style={sub}>
        {INSTITUTE.title} · {itemLabel(item)}
        {mode === "key" ? " · Answer key and grading guides" : mode === "answers" ? " · My answers" : ""}
      </p>
      {mode !== "key" && <PrintBlocks blocks={a.intro} />}
      {showMine && (
        <p style={{ ...muted, fontSize: "10pt" }}>
          Part A: {result.a.score ?? "not taken"}
          {result.a.score != null ? ` of ${result.a.of}` : ""} · Part B: {result.b.satisfactory} of {result.b.of} marked satisfactory · Part C:{" "}
          {result.c.met} of {result.c.of} standards met{result.passed ? " · Passed" : ""}
          {progress?.elderAt ? ` · Read with ${progress.elder ?? "an elder"}` : ""}
        </p>
      )}

      <h2 style={h2}>{a.a.title}</h2>
      {a.a.questions.map((q, i) => (
        <div key={i} style={{ breakInside: "avoid", margin: "0 0 8pt" }}>
          <p style={{ margin: "6pt 0 2pt" }}>
            {i + 1}. <Runs runs={q.q} links={PRINT} />
          </p>
          {mode !== "key" &&
            q.choices.map((c, ci) => (
              <p key={ci} style={{ margin: "0 0 0 14pt" }}>
                {showMine && progress?.picks?.[i] === ci ? "☒" : "☐"} {LETTERS[ci]}. <Runs runs={c} links={PRINT} />
              </p>
            ))}
          {showKey && (
            <p style={{ margin: "2pt 0 0 14pt", fontSize: "10pt", ...muted }}>
              Answer {LETTERS[q.answer]} ({q.from}). Why the closest wrong answer is wrong: <Runs runs={q.why} links={PRINT} />
            </p>
          )}
        </div>
      ))}

      <h2 style={h2}>{a.b.title}</h2>
      {mode !== "key" && <PrintBlocks blocks={a.b.intro} />}
      {a.b.questions.map((q, i) => (
        <div key={i} style={{ margin: "0 0 8pt" }}>
          <p style={{ margin: "6pt 0 2pt", breakAfter: "avoid" }}>
            {i + 1}. <Runs runs={q.q} links={PRINT} />
          </p>
          {mode === "blank" && <Lines count={8} />}
          {showMine && <Answer text={progress?.answers[`b${i + 1}`]} lines={8} />}
          {showKey && (
            <p style={{ margin: "2pt 0 0 14pt", fontSize: "10pt", ...muted }}>
              Grading guide: <Runs runs={q.guide} links={PRINT} />
              {showMine && progress?.marks[`b${i + 1}`] != null ? ` (I marked it ${progress.marks[`b${i + 1}`] ? "satisfactory" : "not yet satisfactory"}.)` : ""}
            </p>
          )}
        </div>
      ))}

      <h2 style={h2}>{a.c.title}</h2>
      {mode !== "key" && <PrintBlocks blocks={a.c.intro} />}
      {mode === "blank" && <Lines count={24} />}
      {showMine && <Answer text={progress?.answers.c} lines={24} />}
      {showKey && (
        <div style={{ breakInside: "avoid" }}>
          <p style={{ margin: "6pt 0 2pt", fontWeight: 600 }}>Rubric</p>
          {a.c.rubric.map((r) => (
            <p key={r.name} style={{ margin: "0 0 2pt 14pt", fontSize: "10pt" }}>
              {showMine ? (progress?.marks[`c:${r.name}`] ? "☒ " : "☐ ") : ""}
              <strong>{r.name}.</strong> <Runs runs={r.text} links={PRINT} />
            </p>
          ))}
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------

/** Every lesson and assessment begun, with what the student wrote. */
export function InstituteNotebook({ state, onDone }: { state: GuideState; onDone: () => void }) {
  const begun = ITEMS.filter((it) => itemStarted(state, it));
  const chunks = [...new Set(begun.map((it) => it.chunk))];
  const [loaded, setLoaded] = useState<Map<string, Module | Exam> | null>(null);
  useEffect(() => {
    let live = true;
    Promise.all(chunks.map(async (c) => [c, await loadChunk(c)] as const))
      .then((pairs) => live && setLoaded(new Map(pairs)))
      .catch(() => live && setLoaded(new Map()));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chunks.join(",")]);
  usePrintWhen(loaded != null, onDone);
  const today = new Date().toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });

  return (
    <Sheet>
      <h1 style={h1}>My notebook</h1>
      <p style={sub}>
        {INSTITUTE.title} · {today}
      </p>
      {begun.length === 0 && <p>No lessons begun yet.</p>}
      {loaded &&
        begun.map((it) => {
          const data = loaded.get(it.chunk);
          if (!data) return null;
          if (it.kind === "lesson") {
            const lesson = (data as Module).lessons.find((l) => l.id === it.id);
            const p = state.lessons[it.id];
            if (!lesson || !p) return null;
            const review = lesson.parts.find((x) => x.key === "review")?.blocks.find((b) => b.t === "ol");
            const turns = lesson.parts.flatMap((x) => x.blocks).filter((b): b is Extract<Block, { t: "p" }> => b.t === "p" && !!b.turn);
            return (
              <section key={it.id}>
                <h2 style={h2}>
                  {itemLabel(it)}. {lesson.title}
                  <span style={{ textTransform: "none", letterSpacing: 0, fontWeight: "normal" }}>
                    {p.completedAt ? ` · finished ${new Date(p.completedAt).toLocaleDateString()}` : ""}
                  </span>
                </h2>
                {turns.map((b) =>
                  p.answers[b.turn!]?.trim() ? (
                    <div key={b.turn} style={{ breakInside: "avoid" }}>
                      <p style={{ margin: "4pt 0 0", ...muted }}>{plainText(b.c).slice(0, 220)}</p>
                      <p style={answerStyle}>{p.answers[b.turn!].trim()}</p>
                    </div>
                  ) : null,
                )}
                {review?.t === "ol" &&
                  review.items.map((q, i) =>
                    p.answers[`review-${i + 1}`]?.trim() ? (
                      <div key={i} style={{ breakInside: "avoid" }}>
                        <p style={{ margin: "4pt 0 0" }}>
                          {i + 1}. <Runs runs={q.c} links={PRINT} />
                        </p>
                        <p style={answerStyle}>{p.answers[`review-${i + 1}`].trim()}</p>
                      </div>
                    ) : null,
                  )}
              </section>
            );
          }
          const a = it.kind === "exam" ? (data as Exam) : (data as Module).assessment;
          return (
            <section key={it.id} style={{ breakBefore: "page" }}>
              <AssessmentBody item={it} a={a} progress={state.assessments?.[it.id]} mode="answers" />
            </section>
          );
        })}
    </Sheet>
  );
}

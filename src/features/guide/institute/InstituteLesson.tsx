import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Check, ChevronLeft, CircleCheck, LayoutPanelLeft, Printer } from "lucide-react";
import { api } from "../../../api/client";
import { useBooks, useCommentarySources, useCreateCatechismMemory, useResources } from "../../../api/queries";
import { Button } from "../../../components/ui/Button";
import { cardClass, cx, linkClass, pageClass, sectionLabelClass } from "../../../components/ui/classes";
import { bookName } from "../../../lib/passage";
import { onDesktop } from "../../../lib/platform";
import { usePane, usePaneParams } from "../../../workspace/PaneContext";
import { AnswerBox } from "../AnswerBox";
import { markDone, sectionId, unmarkDone, type LessonProgress, type Standard } from "../course";
import { layOutPanes, openBookBeside, openStep } from "../openStep";
import { useGuide } from "../useGuideData";
import { Blocks, Runs, type Links } from "./Blocks";
import { INSTITUTE, itemAfter, readingBook, itemLabel, itemTitle, lessonTasksDone, LESSON_TASKS, loadChunk, refPassage, reviewAnswered, type Item } from "./data";
import { AssessmentView } from "./InstituteAssessment";
import { LessonSheet } from "./InstitutePrint";
import type { Exam, Module, ReadingLesson, Ref } from "./types";

export function useChunk(chunk: string | undefined) {
  return useQuery({ queryKey: ["guideChunk", chunk], queryFn: () => loadChunk(chunk!), enabled: !!chunk, staleTime: Infinity, gcTime: 10 * 60_000 });
}

/** Scripture opens in the Bible beside the Guide; the Standards in the Confessions. */
export function useLessonLinks(): Links {
  const { id: paneId } = usePane();
  return useMemo(
    () => ({
      onRef: (r: Ref) => void openStep({ pane: "bible", passage: refPassage(r) }, paneId),
      onStd: (doc: Standard, n: number, section: number | null) => void openStep({ pane: "westminster", doc, n, section: section ?? undefined }, paneId),
    }),
    [paneId],
  );
}

/** A lesson, an assessment or an examination of the Institute, once its file has loaded. */
export function InstituteItemView({ item }: { item: Item }) {
  const { data, error } = useChunk(item.chunk);
  if (error) return <p className={cx(pageClass, "text-sm text-ink-3")}>This part of the course could not be opened.</p>;
  if (!data) return <p className={cx(pageClass, "text-sm text-ink-3")}>Opening…</p>;
  if (item.kind === "exam") return <AssessmentView item={item} assessment={data as Exam} />;
  const mod = data as Module;
  if (item.kind === "assessment") return <AssessmentView item={item} assessment={mod.assessment} />;
  const lesson = mod.lessons.find((l) => l.id === item.id);
  return lesson ? <LessonView item={item} lesson={lesson} /> : null;
}

export function BackToCourse() {
  const [, setParams] = usePaneParams("guide");
  return (
    <button type="button" onClick={() => setParams({ lessonId: null })} className={cx(linkClass, "mb-3 inline-flex items-center gap-1 text-sm")}>
      <ChevronLeft className="h-4 w-4" aria-hidden="true" /> {INSTITUTE.title}
    </button>
  );
}

export function NextButton({ id }: { id: string }) {
  const [, setParams] = usePaneParams("guide");
  const after = itemAfter(id);
  if (!after) return null;
  return (
    <Button variant="ghost" icon={ArrowRight} onClick={() => setParams({ lessonId: after.id })}>
      {itemLabel(after)}: {itemTitle(after)}
    </Button>
  );
}

const TASK_LABEL: Record<(typeof LESSON_TASKS)[number], string> = {
  scripture: "Read the assigned Scripture",
  read: "Read the lesson",
  memorize: "Learn the catechism question",
  review: "Answer the review questions",
};

function LessonView({ item, lesson }: { item: Extract<Item, { kind: "lesson" }>; lesson: ReadingLesson }) {
  const { state, isLoaded, update } = useGuide();
  const progress = state.lessons[lesson.id];
  const links = useLessonLinks();
  const { id: paneId } = usePane();
  const { data: commentarySources } = useCommentarySources();
  const { data: books } = useBooks();
  const [printing, setPrinting] = useState(false);
  const now = () => new Date().toISOString();
  const change = (c: (p: LessonProgress) => LessonProgress) => update(lesson.id, c);

  // Opening a lesson starts it and makes it the one to continue, once the
  // stored progress has loaded (or the default would be written over it).
  useEffect(() => {
    if (isLoaded && (!state.lessons[lesson.id] || state.current !== lesson.id)) update(lesson.id, (p) => p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, lesson.id]);

  const tick = (task: string, on: boolean) => change((p) => (on ? markDone(p, task, now()) : unmarkDone(p, task)));

  // The four tasks tick themselves when the work is found; any can be
  // ticked by hand, and a tick stays.
  const [doc, question] = lesson.memorize;
  const { data: cards } = useQuery({ queryKey: ["catechismMemory"], queryFn: api.listCatechismMemory });
  const learning = !!cards?.some((c) => c.westminster_section_id === sectionId(doc, question));
  const opened = lesson.passages.every((_, i) => progress?.done[`p:${i}`]);
  const answered = reviewAnswered(progress, lesson.reviewCount);
  useEffect(() => {
    if (!progress) return;
    if (learning && !progress.done.memorize) tick("memorize", true);
    if (opened && !progress.done.scripture) tick("scripture", true);
    if (answered === lesson.reviewCount && !progress.done.review) tick("review", true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [learning, opened, answered, !!progress]);

  // Reaching the end of the lesson ticks "Read the lesson".
  const end = useRef<HTMLDivElement>(null);
  const readDone = !!progress?.done.read;
  useEffect(() => {
    const el = end.current;
    if (!el || readDone || !progress) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) tick("read", true);
    });
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readDone, !!progress]);

  const refLabel = (r: Ref) => {
    const p = refPassage(r);
    return `${bookName(books, p.book)} ${p.chapter}${p.verse ? `:${p.verse}${p.to ? `–${p.to}` : ""}` : ""}`;
  };
  const done = lessonTasksDone(progress);

  return (
    <div className={pageClass}>
      <BackToCourse />
      <p className={sectionLabelClass}>
        Track {item.track.n} · Module {item.module.n}. {item.module.title} · Lesson {lesson.n}
      </p>
      <h1 className="reading-font mb-3 text-2xl font-semibold text-ink">{lesson.title}</h1>
      <div className="reading-font text-base leading-relaxed text-ink-2">
        <Blocks blocks={lesson.lead} links={links} />
      </div>

      <div className="mb-6 mt-4 flex flex-wrap items-center gap-2">
        <Button
          variant="primary"
          icon={LayoutPanelLeft}
          onClick={() =>
            layOutPanes(
              { name: lesson.title, lessonId: lesson.id, passage: refPassage(lesson.passages[0]), study: [], question: { doc, n: question } },
              commentarySources,
            )
          }
        >
          Lay out the panes for this lesson
        </Button>
        {onDesktop && (
          <Button icon={Printer} onClick={() => setPrinting(true)}>
            Print this lesson
          </Button>
        )}
      </div>
      {printing && <LessonSheet item={item} lesson={lesson} progress={progress} onDone={() => setPrinting(false)} />}

      {/* This week: what the course asks of a student besides reading. */}
      <section aria-labelledby={`${lesson.id}-week`} className={cx(cardClass, "mb-8")}>
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <h2 id={`${lesson.id}-week`} className="font-medium text-ink">
            This week
          </h2>
          <span className="text-xs tabular-nums text-ink-3">
            {done} of {LESSON_TASKS.length} done
          </span>
        </div>
        <ul className="space-y-3">
          {LESSON_TASKS.map((task) => {
            const on = !!progress?.done[task];
            return (
              <li key={task} className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => tick(task, !on)}
                  className={cx(
                    "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                    on ? "border-accent bg-accent text-white" : "border-line hover:border-accent",
                  )}
                  aria-pressed={on}
                  aria-label={on ? `${TASK_LABEL[task]}: done; mark not done` : `Mark “${TASK_LABEL[task]}” done`}
                  title={on ? "Done (click to undo)" : "Mark done"}
                >
                  {on && <Check className="h-3 w-3" aria-hidden="true" />}
                </button>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="text-ink">{TASK_LABEL[task]}</p>
                  {task === "scripture" && (
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {lesson.passages.map((r, i) => (
                        <Button
                          key={i}
                          size="sm"
                          icon={progress?.done[`p:${i}`] ? Check : BookOpen}
                          onClick={() => {
                            void openStep({ pane: "bible", passage: refPassage(r) }, paneId);
                            change((p) => markDone(p, `p:${i}`, now()));
                          }}
                        >
                          {refLabel(r)}
                        </Button>
                      ))}
                    </div>
                  )}
                  {task === "read" && <p className="text-xs text-ink-3">Ticks itself when you reach the end.</p>}
                  {task === "memorize" && <LearnButton doc={doc} n={question} learning={learning} ready={!!cards} />}
                  {task === "review" && (
                    <p className="text-xs text-ink-3">
                      {answered} of {lesson.reviewCount} answered, at the end of the lesson.
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <article className="reading-font text-base leading-relaxed text-ink-2">
        {lesson.parts.map((part) => (
          <section key={part.key} aria-labelledby={`${lesson.id}-${part.key}`} className="mb-8">
            <h2 id={`${lesson.id}-${part.key}`} className="mb-2 border-b border-line pb-1 font-sans text-lg font-semibold text-ink">
              {part.title}
            </h2>
            {part.key === "review" ? (
              <ReviewQuestions lesson={lesson} part={part.blocks} progress={progress} change={change} links={links} />
            ) : part.key === "reading" ? (
              <FurtherReading lesson={lesson} blocks={part.blocks} links={links} paneId={paneId} />
            ) : (
              <Blocks
                blocks={part.blocks}
                links={links}
                after={(b) =>
                  b.t === "p" && b.turn ? (
                    <div className="-mt-1 mb-4 font-sans">
                      <AnswerBox
                        rows={5}
                        label="Your turn"
                        placeholder="Write it here before reading on…"
                        initial={progress?.answers[b.turn] ?? ""}
                        onSave={(text) => change((p) => ({ ...p, answers: { ...p.answers, [b.turn!]: text } }))}
                      />
                    </div>
                  ) : null
                }
              />
            )}
            {part.key === "memorize" && (
              <div className="font-sans">
                <LearnButton doc={doc} n={question} learning={learning} ready={!!cards} />
              </div>
            )}
          </section>
        ))}
        <div ref={end} />
      </article>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-4">
        {progress?.completedAt ? (
          <p className="flex items-center gap-1.5 text-sm text-ink-2">
            <CircleCheck className="h-4 w-4 text-accent" aria-hidden="true" /> Finished {new Date(progress.completedAt).toLocaleDateString()}
          </p>
        ) : (
          <Button variant={done === LESSON_TASKS.length ? "primary" : "secondary"} icon={Check} onClick={() => change((p) => ({ ...p, completedAt: now() }))}>
            Finish this lesson
          </Button>
        )}
        <NextButton id={lesson.id} />
      </div>
    </div>
  );
}

function LearnButton({ doc, n, learning, ready }: { doc: Standard; n: number; learning: boolean; ready: boolean }) {
  const create = useCreateCatechismMemory();
  const name = doc === "wlc" ? `Larger Catechism Question ${n}` : `Question ${n}`;
  return (
    <Button
      size="sm"
      className="mt-1"
      icon={learning ? Check : undefined}
      disabled={learning || create.isPending || !ready}
      onClick={() => create.mutate({ westminsterSectionId: sectionId(doc, n), mode: "first-letter" })}
      title="Memory brings the card back for review just before you would forget it; Today shows what is due."
    >
      {learning ? `${name} is in your memory` : `Learn ${name}`}
    </Button>
  );
}

/** The review questions, each with a box for the answer. */
function ReviewQuestions({
  lesson,
  part,
  progress,
  change,
  links,
}: {
  lesson: ReadingLesson;
  part: Module["lessons"][number]["parts"][number]["blocks"];
  progress: LessonProgress | undefined;
  change: (c: (p: LessonProgress) => LessonProgress) => void;
  links: Links;
}) {
  return (
    <>
      {part.map((b, bi) =>
        b.t === "ol" ? (
          <ol key={bi} className="my-3 space-y-5">
            {b.items.map((it, i) => {
              const key = `review-${i + 1}`;
              return (
                <li key={i}>
                  <p>
                    <span className="mr-1 font-sans text-sm tabular-nums text-ink-3">{i + 1}.</span>
                    <Runs runs={it.c} links={links} />
                  </p>
                  <div className="font-sans">
                    <AnswerBox
                      rows={4}
                      label={`Answer to question ${i + 1}`}
                      initial={progress?.answers[key] ?? ""}
                      onSave={(text) => change((p) => ({ ...p, answers: { ...p.answers, [key]: text } }))}
                    />
                  </div>
                </li>
              );
            })}
          </ol>
        ) : (
          <Blocks key={bi} blocks={[b]} links={links} />
        ),
      )}
      {lesson.reviewCount > 0 && (
        <p className="font-sans text-xs text-ink-3">Your answers are kept with your progress and printed in your notebook, to read with an elder.</p>
      )}
    </>
  );
}

/** Further reading, with a way into each book the student's library has. */
function FurtherReading({ lesson, blocks, links, paneId }: { lesson: ReadingLesson; blocks: ReadingLesson["parts"][number]["blocks"]; links: Links; paneId: string }) {
  const { data: resources } = useResources();
  let k = 0;
  return (
    <>
      {blocks.map((b, bi) =>
        b.t === "ul" ? (
          <ul key={bi} className="my-3 list-disc space-y-1.5 pl-6">
            {b.items.map((it, i) => {
              const r = lesson.reading[k++];
              const book = r?.title && resources ? readingBook(resources, r.title, r.author) : undefined;
              return (
                <li key={i} className="pl-1">
                  <Runs runs={it.c} links={links} />
                  {book && (
                    <button type="button" className={cx(linkClass, "ml-2 font-sans text-sm")} onClick={() => openBookBeside(book.id, paneId)}>
                      Open in your library
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <Blocks key={bi} blocks={[b]} links={links} />
        ),
      )}
    </>
  );
}

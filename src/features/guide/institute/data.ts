/**
 * Reformed Doctrine (the course once called the Institute) in the app: its outline (loaded with
 * the course list), its modules and examinations (loaded one file at a time
 * when opened), the order of its lessons and assessments, and what counts
 * as finished and passed. Plain data and pure functions, like course.ts.
 */

import rtiIndex from "../courses/rti/index.json";
import type { AssessmentProgress, GuideState, LessonProgress } from "../course";
import type { Assessment, CourseIndex, Exam, Module, Ref } from "./types";

export const INSTITUTE = rtiIndex as unknown as CourseIndex;

const CHUNKS = import.meta.glob("../courses/rti/[mt]*.json", { import: "default" }) as Record<string, () => Promise<unknown>>;

/** A module ("m01") or a track's examination ("t1"). */
export async function loadChunk(chunk: string): Promise<Module | Exam> {
  const load = CHUNKS[`../courses/rti/${chunk}.json`];
  if (!load) throw new Error(`No part of the course called ${chunk}`);
  return (await load()) as Module | Exam;
}

type TrackMeta = CourseIndex["tracks"][number];
type ModuleMeta = TrackMeta["modules"][number];
type LessonMeta = ModuleMeta["lessons"][number];

/** A lesson, a module's assessment, or a track's examination, in course order. */
export type Item =
  | { kind: "lesson"; id: string; chunk: string; track: TrackMeta; module: ModuleMeta; lesson: LessonMeta }
  | { kind: "assessment"; id: string; chunk: string; track: TrackMeta; module: ModuleMeta }
  | { kind: "exam"; id: string; chunk: string; track: TrackMeta };

export const ITEMS: Item[] = INSTITUTE.tracks.flatMap((track) => [
  ...track.modules.flatMap((module): Item[] => [
    ...module.lessons.map((lesson): Item => ({ kind: "lesson", id: lesson.id, chunk: module.chunk, track, module, lesson })),
    { kind: "assessment", id: module.assessment.id, chunk: module.chunk, track, module },
  ]),
  ...(track.exam ? [{ kind: "exam", id: track.exam.id, chunk: track.exam.chunk, track } as Item] : []),
]);

const BY_ID = new Map(ITEMS.map((it) => [it.id, it]));

export function instituteItem(id: string | null | undefined): Item | undefined {
  return id ? BY_ID.get(id) : undefined;
}

/** "Module 3 · Lesson 2", "Module 3 · Assessment", "Track 1 · Examination". */
export function itemLabel(item: Item): string {
  if (item.kind === "lesson") return `Module ${item.module.n} · Lesson ${item.lesson.n}`;
  if (item.kind === "assessment") return `Module ${item.module.n} · Assessment`;
  return `Track ${item.track.n} · Examination`;
}

export function itemTitle(item: Item): string {
  if (item.kind === "lesson") return item.lesson.title;
  if (item.kind === "assessment") return item.module.title;
  return `${item.track.title}: the track examination`;
}

// ---------------------------------------------------------------------------
// Lessons: what "This week" asks for. These four count; opening each
// assigned passage is remembered as "p:0", "p:1"... and never counted.

export const LESSON_TASKS = ["scripture", "read", "memorize", "review"] as const;

export function lessonTasksDone(p: LessonProgress | undefined): number {
  return LESSON_TASKS.filter((t) => p?.done[t]).length;
}

export function reviewAnswered(p: LessonProgress | undefined, count: number): number {
  let n = 0;
  for (let i = 1; i <= count; i++) if (p?.answers[`review-${i}`]?.trim()) n++;
  return n;
}

// ---------------------------------------------------------------------------
// Assessments: marked as the course says, Part A by its key and Parts B and
// C by the student against the grading guide and the rubric.

export interface AssessmentResult {
  a: { score: number | null; need: number; of: number; passed: boolean };
  b: { satisfactory: number; need: number; of: number; passed: boolean };
  c: { met: number; of: number; passed: boolean };
  passed: boolean;
}

export function assessmentResult(a: Assessment, p: AssessmentProgress | undefined): AssessmentResult {
  const score = p?.score ?? null;
  const bOf = a.b.questions.length;
  const bNeed = a.pass.b?.[0] ?? bOf;
  const satisfactory = a.b.questions.filter((_, i) => p?.marks[`b${i + 1}`] && p.answers[`b${i + 1}`]?.trim()).length;
  const met = p?.answers.c?.trim() ? a.c.rubric.filter((r) => p.marks[`c:${r.name}`]).length : 0;
  const res = {
    a: { score, need: a.pass.a[0], of: a.a.questions.length, passed: score != null && score >= a.pass.a[0] },
    b: { satisfactory, need: bNeed, of: bOf, passed: satisfactory >= bNeed },
    c: { met, of: a.c.rubric.length, passed: a.c.rubric.length > 0 && met === a.c.rubric.length },
  };
  return { ...res, passed: res.a.passed && res.b.passed && res.c.passed };
}

export function emptyAssessment(now: string): AssessmentProgress {
  return { startedAt: now, answers: {}, marks: {} };
}

/** `state` with one assessment's progress changed (started now if it was not). */
export function withAssessment(state: GuideState, id: string, now: string, change: (p: AssessmentProgress) => AssessmentProgress): GuideState {
  const current = state.assessments?.[id] ?? emptyAssessment(now);
  return {
    ...state,
    current: id,
    course: INSTITUTE.id,
    last: { ...state.last, [INSTITUTE.id]: id },
    assessments: { ...state.assessments, [id]: change(current) },
  };
}

// ---------------------------------------------------------------------------
// Where the student is.

export function itemFinished(state: GuideState, item: Item): boolean {
  return item.kind === "lesson" ? !!state.lessons[item.id]?.completedAt : !!state.assessments?.[item.id]?.passedAt;
}

export function itemStarted(state: GuideState, item: Item): boolean {
  return item.kind === "lesson" ? !!state.lessons[item.id] : !!state.assessments?.[item.id];
}

/** The last one opened if it is unfinished, else the first unfinished. */
export function nextItem(state: GuideState): Item | undefined {
  const last = instituteItem(state.last?.[INSTITUTE.id]);
  if (last && !itemFinished(state, last)) return last;
  return ITEMS.find((it) => !itemFinished(state, it));
}

export function instituteBegun(state: GuideState): boolean {
  return ITEMS.some((it) => itemStarted(state, it));
}

export function instituteProgress(state: GuideState): { finished: number; of: number } {
  const lessons = ITEMS.filter((it) => it.kind === "lesson");
  return { finished: lessons.filter((it) => itemFinished(state, it)).length, of: lessons.length };
}

/** The item after this one, in course order. */
export function itemAfter(id: string): Item | undefined {
  const i = ITEMS.findIndex((it) => it.id === id);
  return i >= 0 ? ITEMS[i + 1] : undefined;
}

// ---------------------------------------------------------------------------
// From a verse: the lessons whose exposition quotes a passage that takes in
// this verse (or this chapter, when no verse is given).

export function lessonsTeaching(book: number, chapter: number, verse?: number | null): Item[] {
  const ids = new Set<string>();
  for (const [b, c, v, to, id] of INSTITUTE.taught) {
    if (b !== book || c !== chapter) continue;
    if (verse == null || v === 0 || (verse >= v && verse <= to)) ids.add(id);
  }
  return ITEMS.filter((it) => ids.has(it.id));
}

/** A Ref as the Guide's Passage. */
export function refPassage(r: Ref): { book: number; chapter: number; verse?: number; to?: number } {
  const [book, chapter, verse, to] = r;
  return { book, chapter, ...(verse != null ? { verse } : {}), ...(to != null ? { to } : {}) };
}

// ---------------------------------------------------------------------------
// Further reading: the library book a lesson names, by its author's surname
// and its title give or take punctuation, an article, or a subtitle ("Grace
// Abounding" for "Grace Abounding to the Chief of Sinners").

function titleWords(title: string): string {
  return title
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/^\s*(the|a|an)\s+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function readingBook<T extends { title: string; author: string | null }>(books: T[], title: string, author: string): T | undefined {
  const surname = author.split(/\s+/).pop()!.toLowerCase();
  const want = titleWords(title);
  const mine = books.filter((b) => (b.author ?? "").toLowerCase().includes(surname));
  return (
    mine.find((b) => titleWords(b.title) === want) ??
    mine.find((b) => {
      const have = titleWords(b.title);
      return have.split(" ").length >= 2 && (want.startsWith(`${have} `) || have.startsWith(`${want} `));
    })
  );
}

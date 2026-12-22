/**
 * The guided study on the Westminster Standards (docs/guided-study-plan.md).
 *
 * The course follows the Shorter Catechism. A lesson is data: an
 * introduction, the panes it lays out, and steps. Each step tells the
 * student what to do, can open the pane to do it in, and can notice when it
 * is done -- a highlight in the passage, a note, a memory card, a prayer --
 * by looking at the student's ordinary app content, which stays theirs
 * whether or not the course is ever opened again. A check marks a step done;
 * it never blocks one, and any step can be ticked off by hand.
 *
 * This module is plain data and pure functions (no React, no store), so the
 * pane registry can name a lesson in a pane's title.
 */

import type { PaneKind } from "../../state/workspaceStore";
import { LESSONS } from "./lessons";

/** A Bible reference by book id (Romans is 45): a verse, or verses
 * `verse`..`to` of one chapter, or the whole chapter. */
export interface Passage {
  book: number;
  chapter: number;
  verse?: number;
  to?: number;
}

export type Standard = "wsc" | "wlc" | "wcf";
/** The Standards, and the Reformed confessions a lesson compares them with. */
export type Doc = Standard | "heidelberg" | "belgic";

/** Where a step's button takes the student. */
export type StepOpen =
  | { pane: "bible"; passage: Passage }
  | { pane: "interlinear"; passage: Passage }
  /** A question (or, for the Confession, chapter `n` paragraph `section`),
   * with a commentary source open on it ("whyte"). */
  | { pane: "westminster"; doc: Doc; n: number; section?: number; commentary?: string }
  | { pane: "wordstudy"; strongs: string }
  | { pane: "lexicon"; strongs: string }
  | { pane: "webster"; word: string }
  /** The study panes that follow the Bible, opened on `passage`. */
  | { pane: "crossrefs" | "confession-for-passage" | "citations" | "factbook-for-passage" | "timeline-for-passage" | "encyclopedia-for-passage"; passage: Passage }
  /** A Bible commentary on `passage`, by its code ("mhc" for Matthew Henry). */
  | { pane: "commentary"; passage: Passage; source?: string }
  | { pane: "psalter"; psalm: number }
  | { pane: "search"; query: string }
  /** A person or place in the Factbook, by its id ("Joseph@Gen.30.24-Rev"). */
  | { pane: "factbook"; id: string }
  | { pane: "atlas"; slug?: string; journey?: string }
  | { pane: "encyclopedia"; slug: string }
  | { pane: "timeline"; eventId: number }
  | { pane: "memory" | "prayer" | "notes" | "highlights" | "harmony" | "sermons" }
  /** A library book by its title (and its author's surname, to tell it
   * from another book of the same name), opened at a phrase. When the
   * install lacks it, `fallback` -- a Standards commentary on a question --
   * opens instead. */
  | { pane: "book"; title: string; author?: string; find?: string; fallback: { doc: Standard; n: number; commentary: string } };

export interface QuizQuestion {
  q: string;
  choices: string[];
  /** Index into `choices`. */
  answer: number;
  /** Shown once answered. */
  why?: string;
}

/** How a step notices it is done. */
export type Check =
  /** A box in the Guide; done once something is written. */
  | { type: "answer"; placeholder?: string }
  /** Done once its pane has been opened from the step. */
  | { type: "opened" }
  /** A highlight anywhere in the passage. */
  | { type: "highlight"; passage: Passage }
  /** A verse note in the passage, tagged `tag` or written since the lesson began. */
  | { type: "note"; passage: Passage; tag: string }
  /** Memory cards for these: Shorter Catechism questions, a verse. */
  | { type: "memory"; questions?: number[]; verse?: Passage }
  /** A prayer journal entry tagged `tag` or written since the lesson began. */
  | { type: "prayer"; tag: string }
  /** Questions written for the lesson, then Matthew Henry's from A Scripture
   * Catechism (1703), named by their exact words and read from the copy
   * that ships with the app, each with his own Scripture answer. */
  | { type: "quiz"; questions: QuizQuestion[]; henry?: HenryAsk[] }
  /** A review: the unit's "before" answers, and a box for what the student
   * would say now. */
  | { type: "reflect" };

export interface HenryAsk {
  /** The Shorter Catechism question Henry is opening. */
  question: number;
  /** His question, exactly as printed ("Is man his own end?"). */
  ask: string;
}

export interface Step {
  /** Stable within the lesson: progress is kept by it. */
  id: string;
  title: string;
  /** Paragraphs, separated by blank lines. */
  text: string;
  /** One line on the tool, the first time a lesson uses it. */
  tip?: string;
  open?: StepOpen;
  /** The button's words ("Open Romans 3"); a default is made from `open`. */
  openLabel?: string;
  check?: Check;
  optional?: boolean;
}

/** The panes a lesson lays out: the Guide on the left, the Bible on
 * `passage` beside it, and the study panes on the right, all following the
 * Bible. */
export interface LessonWorkspace {
  passage: Passage;
  study: PaneKind[];
  /** The Confessions pane, on this question, as a tab beside the study panes. */
  question?: number;
}

/** A lesson as written; its number is its place in the course. */
export interface LessonData {
  /** "wsc-33"; kept in progress and in pane params, so never renamed. */
  id: string;
  /** A unit's closing review, which comes after the unit's last lesson. */
  review?: boolean;
  title: string;
  /** The Shorter Catechism questions it teaches. */
  questions: number[];
  intro: string;
  workspace: LessonWorkspace;
  steps: Step[];
}

export interface Lesson extends LessonData {
  number: number;
}

export interface Unit {
  title: string;
  /** What the unit covers, in the Catechism's words. */
  summary: string;
  lessons: Lesson[];
}

// ---------------------------------------------------------------------------
// The Standards' section ids. They are pinned in content.db (see
// SECTION_ID_RANGES in import/reference/westminster.rs) because user.db keeps
// them, so they can be computed here rather than looked up.

const WSC_FIRST_ID = 369;
const WLC_FIRST_ID = 173;
/** Paragraphs in each of the Confession's 33 chapters. */
const WCF_SECTION_COUNTS = [10, 3, 8, 2, 7, 6, 6, 8, 5, 4, 6, 1, 3, 3, 6, 7, 3, 4, 7, 4, 8, 7, 4, 6, 6, 3, 5, 7, 8, 4, 5, 3, 3];

export function sectionId(doc: Doc, n: number, section = 1): number {
  if (doc === "wsc") return WSC_FIRST_ID + n - 1;
  if (doc === "wlc") return WLC_FIRST_ID + n - 1;
  // Heidelberg Q&A N and Belgic Article N (the ranges after 517 and 480).
  if (doc === "heidelberg") return 517 + n;
  if (doc === "belgic") return 480 + n;
  const before = WCF_SECTION_COUNTS.slice(0, n - 1).reduce((a, b) => a + b, 0);
  return 1 + before + section - 1;
}

// ---------------------------------------------------------------------------
// The course

export const UNITS: Unit[] = [
  {
    title: "Scripture",
    summary: "What rule God has given to direct us how we may glorify and enjoy him (Q1–3).",
    lessons: LESSONS.filter((l) => l.questions[0] <= 3),
  },
  {
    title: "What we are to believe concerning God",
    summary: "God, his decrees and works, the fall, and redemption by Christ (Q4–38).",
    lessons: LESSONS.filter((l) => l.questions[0] >= 4 && l.questions[0] <= 38),
  },
  {
    title: "The duty God requires: the law",
    summary: "The moral law and the ten commandments (Q39–84).",
    lessons: LESSONS.filter((l) => l.questions[0] >= 39 && l.questions[0] <= 84),
  },
  {
    title: "The gospel and the means of grace",
    summary: "Faith, repentance, the word, the sacraments and prayer (Q85–107).",
    lessons: LESSONS.filter((l) => l.questions[0] >= 85),
  },
];

/** A course of Guided study: its units, and the lessons in them. */
export interface Course {
  id: string;
  title: string;
  /** One or two sentences, under the title. */
  summary: string;
  units: Unit[];
  lessons: Lesson[];
}

/** Every course, in the order the Guided study page lists them. There is
 * one, and the page opens straight on it; the list is here so that the
 * second is a matter of adding it, and so that the page can say plainly
 * that the Catechism is a course and not the whole of Guided study. */
export const COURSES: Course[] = [
  {
    id: "wsc",
    title: "The Westminster Shorter Catechism",
    summary: "A course through the Catechism, one question per lesson, using the Scripture behind each answer. Go at your own pace.",
    units: UNITS,
    lessons: LESSONS,
  },
];

/** How many of a course's lessons are finished. */
export function courseProgress(course: Course, state: GuideState): { finished: number; of: number } {
  return { finished: course.lessons.filter((l) => state.lessons[l.id]?.completedAt).length, of: course.lessons.length };
}

export function unitOf(lesson: Lesson): Unit | undefined {
  return UNITS.find((u) => u.lessons.some((l) => l.id === lesson.id));
}

/** "Question 33", "Questions 13–15", or for a review its range. */
export function questionsLabel(lesson: Lesson): string {
  const qs = lesson.questions;
  if (qs.length === 1) return `Question ${qs[0]}`;
  const run = qs.every((q, i) => i === 0 || q === qs[i - 1] + 1);
  return run ? `Questions ${qs[0]}–${qs[qs.length - 1]}` : `Questions ${qs.join(", ")}`;
}

export function lessonById(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}

/** The lesson that teaches a Shorter Catechism question (never a review). */
export function lessonForQuestion(question: number): Lesson | undefined {
  return LESSONS.find((l) => !l.review && l.questions.includes(question));
}

/** The Shorter Catechism question a section id holds, or null for another
 * document's section. */
export function wscQuestion(id: number): number | null {
  const n = id - WSC_FIRST_ID + 1;
  return n >= 1 && n <= 107 ? n : null;
}

/** The tag a lesson's notes and prayers carry ("wsc-33"). */
export function lessonTag(lesson: Lesson): string {
  return lesson.id;
}

// ---------------------------------------------------------------------------
// Progress, kept in the setting `guided_study` so it travels with backups.

export const GUIDE_SETTING = "guided_study";

export interface QuizResult {
  picks: number[];
  score: number;
  of: number;
}

export interface LessonProgress {
  startedAt: string;
  completedAt?: string;
  /** Step id -> when it was done. */
  done: Record<string, string>;
  answers: Record<string, string>;
  quiz: Record<string, QuizResult>;
}

/** A module assessment or track examination of a course of reading lessons
 * (the Institute): Part A's picks and score, the answers written for Parts
 * B ("b1"...) and C ("c"), and the student's own marks against the grading
 * guide ("b1": satisfactory) and the rubric ("c:Accuracy": met). */
export interface AssessmentProgress {
  startedAt: string;
  picks?: number[];
  score?: number;
  answers: Record<string, string>;
  marks: Record<string, boolean>;
  /** Read with an elder or a mature believer: when, and (if given) who. */
  elderAt?: string;
  elder?: string;
  passedAt?: string;
}

export interface GuideState {
  lessons: Record<string, LessonProgress>;
  /** The lesson last opened in any course, for Today's "Continue". */
  current?: string;
  /** The course the Guided study page shows ("wsc", "rti"). */
  course?: string;
  /** Each course's lesson last opened, for its own "Continue". */
  last?: Record<string, string>;
  /** Assessments and examinations, by id ("rti.m01.a", "rti.t1.x"). */
  assessments?: Record<string, AssessmentProgress>;
  /** Lessons show their "Go deeper" section open. */
  deeper?: boolean;
  /** The student leads a class: lessons offer a handout and a leader's copy. */
  leader?: boolean;
}

/** Progress on a "Go deeper" item is kept with the lesson's steps under
 * this prefix, so it never counts toward finishing the lesson. */
export const DEEPER_PREFIX = "deeper:";

export const EMPTY_GUIDE: GuideState = { lessons: {} };

export function newProgress(now: string): LessonProgress {
  return { startedAt: now, done: {}, answers: {}, quiz: {} };
}

/** `state` with one lesson's progress changed (started now if it was not). */
export function withLesson(state: GuideState, lessonId: string, now: string, change: (p: LessonProgress) => LessonProgress): GuideState {
  const current = state.lessons[lessonId] ?? newProgress(now);
  const course = courseOf(lessonId);
  return {
    ...state,
    current: lessonId,
    course,
    last: { ...state.last, [course]: lessonId },
    lessons: { ...state.lessons, [lessonId]: change(current) },
  };
}

/** The course a lesson or assessment id belongs to: "rti.m01.l1" is the
 * Institute's ("rti"); the Shorter Catechism course's ids ("wsc-33") have
 * no dot. */
export function courseOf(id: string): string {
  const dot = id.indexOf(".");
  return dot > 0 ? id.slice(0, dot) : "wsc";
}

export function markDone(p: LessonProgress, stepId: string, now: string): LessonProgress {
  return p.done[stepId] ? p : { ...p, done: { ...p.done, [stepId]: now } };
}

export function unmarkDone(p: LessonProgress, stepId: string): LessonProgress {
  if (!p.done[stepId]) return p;
  const done = { ...p.done };
  delete done[stepId];
  return { ...p, done };
}

export function scoreQuiz(questions: QuizQuestion[], picks: number[]): QuizResult {
  return { picks, score: questions.filter((q, i) => picks[i] === q.answer).length, of: questions.length };
}

/** Steps done out of the steps that count (optional ones do not). */
export function stepsDone(lesson: Lesson, p: LessonProgress | undefined): { done: number; of: number } {
  const counted = lesson.steps.filter((s) => !s.optional);
  return { done: counted.filter((s) => p?.done[s.id]).length, of: counted.length };
}

/** The lesson to continue: the one last opened if it is unfinished, else
 * the first unfinished lesson in course order. */
export function nextLesson(state: GuideState, lessons: Lesson[] = LESSONS): Lesson | undefined {
  // The course's own last lesson: the last opened anywhere may be another course's.
  const lastId = state.last?.wsc ?? state.current;
  const current = lastId ? lessons.find((l) => l.id === lastId) : undefined;
  if (current && !state.lessons[current.id]?.completedAt) return current;
  return lessons.find((l) => !state.lessons[l.id]?.completedAt);
}

/** One of Henry's questions with his answer: "Is man his own end?" /
 * no / "No: For none of us lives to himself…, Romans 14:7." */
export interface HenryItem {
  ask: string;
  yes: boolean;
  answer: string;
}

/** Henry's yes-or-no questions on one Shorter Catechism question, from the
 * commentary entry the app ships (reference/westminster_commentary/henry.json):
 * a question on one line, his answer on the next, beginning "Yes" or "No".
 * His few questions answered otherwise are left out. */
export function parseHenry(text: string): HenryItem[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const out: HenryItem[] = [];
  for (let i = 0; i + 1 < lines.length; i++) {
    const ask = lines[i].replace(/^\d+\.\s*/, "");
    const m = lines[i + 1].match(/^(Yes|No)\b/);
    if (ask.endsWith("?") && m) out.push({ ask, yes: m[1] === "Yes", answer: lines[i + 1] });
  }
  return out;
}

export function henryQuestion(item: HenryItem): QuizQuestion {
  return { q: item.ask, choices: ["Yes", "No"], answer: item.yes ? 0 : 1, why: item.answer };
}

/** Whether a verse range overlaps a passage. */
export function overlaps(passage: Passage, book: number, chapter: number, verseStart: number, verseEnd: number): boolean {
  if (passage.book !== book || passage.chapter !== chapter) return false;
  if (passage.verse == null) return true;
  const to = passage.to ?? passage.verse;
  return verseStart <= to && verseEnd >= passage.verse;
}

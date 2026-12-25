/**
 * A course written as reading lessons (docs/courses-plan.md): Reformed
 * Doctrine, as tools/build-course.py writes it from the
 * course's Markdown into src/features/guide/courses/<course>/.
 *
 * The JSON is plain data. Text is a list of runs, references already
 * resolved: a Scripture link carries [book, chapter, verse?, to?], a
 * Standards link [doc, n, section | null, section id].
 */

import type { Standard } from "../course";

/** [book, chapter], [book, chapter, verse] or [book, chapter, verse, to]. */
export type Ref = number[];

export type Run =
  | string
  | { b: Run[] }
  | { i: Run[] }
  | { a: string; c: Run[] }
  | { r: Ref; c: string }
  | { s: [Standard, number, number | null, number]; c: string }
  | { br: 1 };

export type Block =
  /** A paragraph; `turn` names a "Your turn" exercise's answer ("turn-1"). */
  | { t: "p"; c: Run[]; turn?: string }
  | { t: "h"; c: Run[] }
  /** A block quote, paragraph by paragraph. */
  | { t: "q"; c: Run[][] }
  | { t: "ol" | "ul"; items: { c: Run[]; sub?: Block[] }[] }
  | { t: "table"; head: Run[][]; rows: Run[][][] };

export type PartKey =
  | "objectives"
  | "scripture"
  | "confession"
  | "terms"
  | "exposition"
  | "history"
  | "errors"
  | "application"
  | "comfort"
  | "memorize"
  | "review"
  | "reading"
  | "sources";

export interface Reading {
  author: string;
  title: string | null;
  level: "introductory" | "advanced" | null;
}

export interface ReadingLesson {
  /** "rti.m01.l1": kept in progress, so never renamed (ids.json pins it). */
  id: string;
  n: number;
  title: string;
  lead: Block[];
  parts: { key: PartKey; title: string; blocks: Block[] }[];
  /** The assigned Scripture. */
  passages: Ref[];
  /** The catechism question to learn by heart. */
  memorize: [Standard, number];
  reviewCount: number;
  turns: number;
  reading: Reading[];
  /** The passages its exposition quotes. */
  taught: Ref[];
}

export interface PartAQuestion {
  q: Run[];
  choices: Run[][];
  /** Index into `choices`. */
  answer: number;
  /** "Lesson 3" or "Module 12": where it was taught. */
  from: string;
  /** Why the best wrong answer is wrong. */
  why: Run[];
}

export interface Assessment {
  /** "rti.m01.a" for a module's assessment, "rti.t1.x" for a track's examination. */
  id: string;
  kind: "assessment" | "exam";
  title: string;
  intro: Block[];
  /** At least a[0] of a[1] in Part A, and b[0] of b[1] in Part B. */
  pass: { a: [number, number]; b: [number, number] | null };
  a: { title: string; intro: Block[]; questions: PartAQuestion[] };
  b: { title: string; intro: Block[]; questions: { q: Run[]; guide: Run[] }[]; guideIntro: Block[] };
  c: { title: string; intro: Block[]; rubric: { name: string; text: Run[] }[]; rubricHead: string; guideIntro: Block[] };
  extra?: { title: string; blocks: Block[] }[];
}

export interface Module {
  id: string;
  n: number;
  title: string;
  track: number;
  about: Block[];
  lessons: ReadingLesson[];
  assessment: Assessment;
}

export interface Exam extends Assessment {
  track: number;
}

/** The outline, loaded with the course list. */
export interface CourseIndex {
  id: string;
  title: string;
  about: { title: string; blocks: Block[] }[];
  tracks: {
    n: number;
    title: string;
    /** What the track says before its first module, if anything. */
    lead?: Block[];
    /** Its "###" sections there ("Before you begin this track"). */
    parts?: { title: string; blocks: Block[] }[];
    modules: {
      id: string;
      n: number;
      title: string;
      /** The file the module's lessons are in ("m01"). */
      chunk: string;
      summary: Run[];
      lessons: { id: string; n: number; title: string; reviewCount: number; turns: number }[];
      assessment: { id: string; title: string };
    }[];
    exam: { id: string; title: string; chunk: string } | null;
  }[];
  /** [book, chapter, verse, to, lesson id] for each passage a lesson expounds
   * (verse and to are 0 for a whole chapter). */
  taught: [number, number, number, number, string][];
}

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { EMPTY_GUIDE, courseOf, nextLesson, sectionId, withLesson, type GuideState } from "../course";
import { parseRoute, routeFor } from "../../../workspace/paneKinds";
import {
  INSTITUTE,
  ITEMS,
  assessmentResult,
  instituteItem,
  itemAfter,
  lessonsTeaching,
  readingBook,
  loadChunk,
  nextItem,
  withAssessment,
} from "./data";
import type { Assessment, Block, Exam, Module, Run } from "./types";

const NOW = "2026-12-13T12:00:00.000Z";
const PINNED: string[] = JSON.parse(readFileSync(join(__dirname, "../../../../reference/courses/rti/ids.json"), "utf8"));

async function allChunks(): Promise<(Module | Exam)[]> {
  const chunks = [...new Set(ITEMS.map((it) => it.chunk))];
  return Promise.all(chunks.map(loadChunk));
}

function walkRuns(blocks: Block[], visit: (r: Run) => void) {
  const runs = (rs: Run[]) => {
    for (const r of rs) {
      visit(r);
      if (typeof r === "object" && "b" in r) runs(r.b);
      if (typeof r === "object" && "i" in r) runs(r.i);
      if (typeof r === "object" && "a" in r) runs(r.c);
    }
  };
  for (const b of blocks) {
    if (b.t === "p" || b.t === "h") runs(b.c);
    else if (b.t === "q") b.c.forEach(runs);
    else if (b.t === "ol" || b.t === "ul")
      b.items.forEach((it) => {
        runs(it.c);
        if (it.sub) walkRuns(it.sub, visit);
      });
    else if (b.t === "table") [b.head, ...b.rows].forEach((row) => row.forEach(runs));
  }
}

describe("the Institute as built", () => {
  it("has six tracks, forty-four modules and a hundred and seventy-six lessons, in order", () => {
    expect(INSTITUTE.tracks.map((t) => t.n)).toEqual([1, 2, 3, 4, 5, 6]);
    const modules = INSTITUTE.tracks.flatMap((t) => t.modules);
    expect(modules.map((m) => m.n)).toEqual(Array.from({ length: 44 }, (_, i) => i + 1));
    expect(ITEMS.filter((it) => it.kind === "lesson")).toHaveLength(176);
    expect(ITEMS.filter((it) => it.kind === "assessment")).toHaveLength(44);
    expect(ITEMS.filter((it) => it.kind === "exam")).toHaveLength(6);
  });

  it("ships every id it has ever shipped, and only those", () => {
    expect(ITEMS.map((it) => it.id).sort()).toEqual([...PINNED].sort());
    expect(new Set(ITEMS.map((it) => it.id)).size).toBe(ITEMS.length);
    for (const it of ITEMS) expect(courseOf(it.id)).toBe(INSTITUTE.id);
  });

  it("loads every module and examination, and their lessons match the outline", async () => {
    const chunks = await allChunks();
    for (const it of ITEMS) {
      const want = it.kind === "exam" ? it.id : it.module.id;
      const data = chunks.find((c) => c.id === want);
      expect(data, it.id).toBeDefined();
      if (it.kind === "lesson") expect((data as Module).lessons.find((l) => l.id === it.id)?.title).toBe(it.lesson.title);
      if (it.kind === "assessment") expect((data as Module).assessment.id).toBe(it.id);
    }
  });

  it("gives every lesson its twelve parts, passages, a question to learn and eight review questions", async () => {
    for (const c of await allChunks()) {
      if (!("lessons" in c)) continue;
      for (const l of c.lessons) {
        expect(l.parts.filter((p) => p.key !== "sources")).toHaveLength(12);
        expect(l.passages.length, l.id).toBeGreaterThan(0);
        expect(["wsc", "wlc"]).toContain(l.memorize[0]);
        expect(l.reviewCount, l.id).toBe(8);
      }
    }
  });

  it("links only real books, chapters and Standards sections", async () => {
    for (const c of await allChunks()) {
      const blocks: Block[] = "lessons" in c ? [...c.about, ...c.lessons.flatMap((l) => [...l.lead, ...l.parts.flatMap((p) => p.blocks)])] : c.intro;
      walkRuns(blocks, (r) => {
        if (typeof r !== "object") return;
        if ("r" in r) {
          expect(r.r[0]).toBeGreaterThanOrEqual(1);
          expect(r.r[0]).toBeLessThanOrEqual(66);
          expect(r.r[1]).toBeGreaterThanOrEqual(1);
        }
        if ("s" in r) {
          const [doc, n, section, id] = r.s;
          expect(sectionId(doc, n, section ?? undefined), r.c).toBe(id);
        }
      });
    }
  });

  it("keys every Part A question to one of its four choices", async () => {
    const assessments: Assessment[] = (await allChunks()).map((c) => ("lessons" in c ? c.assessment : c));
    expect(assessments).toHaveLength(50);
    for (const a of assessments) {
      expect(a.a.questions).toHaveLength(a.pass.a[1]);
      for (const q of a.a.questions) {
        expect(q.choices).toHaveLength(4);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(4);
      }
      expect(a.b.questions.length).toBe(a.pass.b?.[1] ?? a.b.questions.length);
      for (const q of a.b.questions) expect(q.guide.length, a.id).toBeGreaterThan(0);
      // Five standards, named by the course (most often Accuracy, Use of
      // Scripture, Reasoning, Clarity and Tone).
      expect(a.c.rubric, a.id).toHaveLength(5);
      for (const r of a.c.rubric) expect(r.name && r.text.length, a.id).toBeTruthy();
    }
  });
});

describe("progress in the Institute", () => {
  it("keeps each course's place: an Institute lesson does not move the Catechism's", () => {
    let s: GuideState = withLesson(EMPTY_GUIDE, "wsc-1", NOW, (p) => p);
    s = withLesson(s, "rti.m01.l2", NOW, (p) => p);
    expect(s.current).toBe("rti.m01.l2");
    expect(s.course).toBe("rti");
    expect(s.last).toEqual({ wsc: "wsc-1", rti: "rti.m01.l2" });
    expect(nextLesson(s)?.id).toBe("wsc-1");
    expect(nextItem(s)?.id).toBe("rti.m01.l2");
  });

  it("goes on to the next unfinished item once the last is finished", () => {
    let s = withLesson(EMPTY_GUIDE, "rti.m01.l1", NOW, (p) => ({ ...p, completedAt: NOW }));
    expect(nextItem(s)?.id).toBe("rti.m01.l2");
    s = withAssessment(s, "rti.m01.a", NOW, (p) => ({ ...p, passedAt: NOW }));
    expect(s.current).toBe("rti.m01.a");
    expect(nextItem(s)?.id).toBe("rti.m01.l2");
    expect(itemAfter("rti.m01.l4")?.id).toBe("rti.m01.a");
    expect(itemAfter("rti.m06.a")?.id).toBe("rti.t1.x");
    expect(itemAfter("rti.t1.x")?.id).toBe("rti.m07.l1");
  });

  it("passes an assessment as the course marks it", async () => {
    const m01 = (await loadChunk("m01")) as Module;
    const a = m01.assessment;
    const right = a.a.questions.map((q) => q.answer);
    const allB = Object.fromEntries(a.b.questions.map((_, i) => [`b${i + 1}`, "An answer."]));
    const rubric = Object.fromEntries(a.c.rubric.map((r) => [`c:${r.name}`, true]));
    const base = { startedAt: NOW, answers: { ...allB, c: "An essay." }, marks: { ...rubric } };

    // Part A 8 of 10, four of five B answers satisfactory, every standard met.
    const fourB = { b1: true, b2: true, b3: true, b4: true, b5: false };
    expect(assessmentResult(a, { ...base, picks: right, score: 8, marks: { ...base.marks, ...fourB } }).passed).toBe(true);
    expect(assessmentResult(a, { ...base, picks: right, score: 7, marks: { ...base.marks, ...fourB } }).a.passed).toBe(false);
    expect(assessmentResult(a, { ...base, score: 10, marks: { ...base.marks, b1: true, b2: true, b3: true } }).b.passed).toBe(false);
    const oneShort = { ...base.marks, ...fourB, "c:Tone": false };
    expect(assessmentResult(a, { ...base, score: 10, marks: oneShort }).c.passed).toBe(false);
    // A mark on an empty answer does not count.
    expect(assessmentResult(a, { ...base, score: 10, answers: { c: "x" }, marks: { ...base.marks, ...fourB } }).b.satisfactory).toBe(0);
  });

  it("reads the examinations' own pass marks", async () => {
    const t2 = (await loadChunk("t2")) as Exam;
    const t3 = (await loadChunk("t3")) as Exam;
    expect(t2.pass).toEqual({ a: [8, 10], b: [2, 3] });
    expect(t3.pass).toEqual({ a: [8, 10], b: [5, 6] });
    expect(t3.b.title).toBe("Part B. Interpreting a passage");
    expect(((await loadChunk("t4")) as Exam).pass).toEqual({ a: [8, 10], b: [3, 4] });
    // "8 of 10 questions in Part A and 4 of 5 in Part B".
    expect(((await loadChunk("m31")) as Module).assessment.pass).toEqual({ a: [8, 10], b: [4, 5] });
  });

  it("reads one Grading guide holding both Part B and Part C (Module 32 on)", async () => {
    const a = ((await loadChunk("m32")) as Module).assessment;
    expect(a.b.questions.every((q) => q.guide.length > 0)).toBe(true);
    expect(a.c.guideIntro.length).toBeGreaterThan(0);
    expect(a.c.rubric.map((r) => r.name)).toEqual(["Accuracy", "Use of Scripture", "Reasoning", "Clarity", "Tone"]);
  });

  it("links whole chapters after a verse range: 2 Chronicles 19:8-11, 29 and 30", async () => {
    const l = ((await loadChunk("m33")) as Module).lessons[2];
    const refs: number[][] = [];
    for (const part of l.parts) walkRuns(part.blocks, (r) => typeof r === "object" && "r" in r && r.r[0] === 14 && refs.push(r.r));
    expect(refs).toContainEqual([14, 19, 8, 11]);
    expect(refs).toContainEqual([14, 29]);
    expect(refs).toContainEqual([14, 30]);
  });

  it("keeps what a track says before its first module", () => {
    const [t4, t5, t6] = INSTITUTE.tracks.slice(3);
    for (const t of [t4, t5, t6]) {
      expect(t.lead?.length).toBeGreaterThan(0);
      expect(t.parts?.map((p) => p.title)).toEqual(["Before you begin this track"]);
    }
    expect(t4.parts![0].blocks.some((b) => b.t === "table")).toBe(true);
  });
});

describe("the Institute in the app", () => {
  it("finds the lessons that expound a verse", () => {
    // John 17:3 is expounded in Module 1, Lesson 1.
    expect(lessonsTeaching(43, 17, 3).map((it) => it.id)).toContain("rti.m01.l1");
    expect(lessonsTeaching(43, 17, 3).map((it) => it.id)).not.toContain("rti.m21.l4");
  });

  it("opens an Institute lesson by its address", () => {
    const route = routeFor({ kind: "guide", params: { lessonId: "rti.m03.l2" } });
    expect(parseRoute(route)).toEqual({ kind: "guide", params: { lessonId: "rti.m03.l2" } });
    expect(instituteItem("rti.m03.l2")?.kind).toBe("lesson");
    expect(instituteItem("wsc-1")).toBeUndefined();
  });
});

describe("further reading in the library", () => {
  const books = [
    { title: "Grace Abounding", author: "John Bunyan" },
    { title: "Of Communion with God the Father, Son and Holy Ghost", author: "John Owen" },
    { title: "Institutes of the Christian Religion", author: "John Calvin" },
    { title: "Works of Jonathan Edwards, Volume One", author: "Jonathan Edwards" },
  ];
  it("finds a book by its author and its title, give or take punctuation or a subtitle", () => {
    expect(readingBook(books, "Grace Abounding to the Chief of Sinners", "John Bunyan")?.title).toBe("Grace Abounding");
    expect(readingBook(books, "Of Communion with God the Father, Son, and Holy Ghost", "John Owen")?.author).toBe("John Owen");
    expect(readingBook(books, "Institutes of the Christian Religion", "John Calvin")).toBeDefined();
  });
  it("does not take another author's book, or a different book of the same author", () => {
    expect(readingBook(books, "Grace Abounding to the Chief of Sinners", "John Owen")).toBeUndefined();
    expect(readingBook(books, "The End for Which God Created the World", "Jonathan Edwards")).toBeUndefined();
    expect(readingBook(books, "Commentary on Romans", "John Calvin")).toBeUndefined();
  });
});

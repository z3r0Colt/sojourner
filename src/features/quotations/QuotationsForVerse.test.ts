import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Book, Passage, PassageRef } from "../../api/types";
import { refKey } from "../../lib/passage";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const NAMES: Record<number, string> = { 2: "Exodus", 4: "Numbers", 19: "Psalms", 23: "Isaiah", 40: "Matthew", 41: "Mark", 42: "Luke", 43: "John", 58: "Hebrews" };
const BOOKS = Object.entries(NAMES).map(([id, name]) => ({ id: Number(id), name })) as unknown as Book[];
/** Verses the stand-in translation lacks, as the BSB lacks Mark 15:28. */
let missing: string[] = [];
const openPassage = vi.fn();

vi.mock("../../api/queries", () => ({
  useBooks: () => ({ data: BOOKS }),
  usePassages: (refs: PassageRef[]) => {
    const data = refs.map((ref) => ({ ref, verses: missing.includes(refKey(ref)) ? [] : [{ verse: ref.verse_start, text: `words of ${refKey(ref)}` }] })) as unknown as Passage[];
    return { data, byKey: new Map(data.map((p) => [refKey(p.ref), p])) };
  },
  useTranslations: () => ({ data: [] }),
  usePassagesIn: () => ({ data: undefined, byKey: new Map() }),
}));
const openContent = vi.fn();
vi.mock("../../workspace/openContent", () => ({ openContent: (...args: unknown[]) => openContent(...args), openPassage: (...args: unknown[]) => openPassage(...args), targetFor: () => "here" }));
vi.mock("../sermons/StudyActions", () => ({ SendToSermonButton: () => null }));

const { QuotationsForVerse } = await import("./QuotationsForVerse");

let host: HTMLDivElement;
let root: Root;
const show = (bookId: number, chapter: number, verse: number, kind?: "allusions") => {
  act(() => root.render(createElement(QuotationsForVerse, { kind, bookId, chapter, verse, testament: bookId < 40 ? "OT" : "NT" })));
  return host.textContent ?? "";
};

beforeEach(() => {
  missing = [];
  openPassage.mockClear();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
});

describe("the quotations of a verse", () => {
  it("shows where a verse of the Old Testament is quoted, with the words", () => {
    const text = show(23, 53, 1);
    expect(text).toContain("Quoted in");
    expect(text).toContain("John 12:38");
    expect(text).toContain("words of 43:12:38:38");
  });

  it("shows what a verse of the New quotes, and what to compare", () => {
    const text = show(43, 19, 36);
    expect(text).toContain("Quotes from");
    expect(text).toContain("Psalms 34:20");
    expect(text).toContain("Compare Exodus 12:46, Numbers 9:12");
  });

  it("opens the passage", () => {
    show(43, 19, 36);
    act(() => host.querySelector<HTMLButtonElement>("li button")!.click());
    expect(openPassage).toHaveBeenCalledWith({ bookId: 19, chapter: 34, verse: 20 }, { target: "here" });
  });

  it("labels a quotation only the King James has, and says when the words are missing", () => {
    // On the verse that quotes, the label is the quotation's, not Psalm 22:18's.
    expect(show(40, 27, 35)).toContain("The quotation is in the King James and its Greek text");
    expect(host.querySelector("li button")!.textContent).not.toContain("King James");
    missing = ["41:15:28:28"];
    const text = show(23, 53, 12);
    expect(text).toContain("Mark 15:28Not in the translation you are reading.In the King James");
    expect(text).toContain("Luke 22:37");
  });

  it("offers the Septuagint under a quotation from the Septuagint, and under no other", () => {
    show(58, 10, 5);
    expect(host.querySelector("[aria-expanded]")?.textContent).toBe("Compare the Septuagint");
    show(43, 19, 36);
    expect(host.querySelector("[aria-expanded]")).toBeNull();
  });

  it("shows allusions from either side, and opens the page on them", () => {
    expect(show(42, 23, 49, "allusions")).toContain("Alludes to");
    expect(host.textContent).toContain("Psalms 38:11");
    const text = show(19, 22, 7, "allusions");
    expect(text).toContain("Alluded to in");
    expect(text).toContain("Matthew 27:39");
    act(() => [...host.querySelectorAll("button")].find((b) => b.textContent === "All of Psalms")!.click());
    expect(openContent).toHaveBeenCalledWith("quotations", { bookId: 19, allusions: true }, { target: "here" });
  });

  it("draws nothing for a verse with no quotation", () => {
    expect(show(43, 11, 35)).toBe("");
  });
});

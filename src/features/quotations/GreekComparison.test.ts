import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Book, Passage, PassageRef, Translation } from "../../api/types";
import { refKey } from "../../lib/passage";
import { QUOTATIONS } from "./quotations";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const BOOKS = [{ id: 19, name: "Psalms" }, { id: 58, name: "Hebrews" }] as unknown as Book[];
const TRANSLATIONS = [
  { id: 21, code: "WH", name: "Westcott-Hort" },
  { id: 5, code: "KJV", name: "King James" },
  { id: 19, code: "TR", name: "Textus Receptus" },
] as unknown as Translation[];
/** Hebrews 10:5 in part, by edition. The second is no edition's words. */
const GREEK: Record<number, string> = { 19: "λέγει, Θυσίαν καὶ προσφορὰν οὐκ ἠθέλησας,", 21: "" };

vi.mock("../../api/queries", () => ({
  useBooks: () => ({ data: BOOKS }),
  useTranslations: () => ({ data: TRANSLATIONS }),
  usePassagesIn: (id: number, refs: PassageRef[]) => {
    const data = refs.map((ref) => ({ ref, verses: GREEK[id] ? [{ verse: ref.verse_start, text: GREEK[id] }] : [] })) as unknown as Passage[];
    return { data, byKey: new Map(data.map((p) => [refKey(p.ref), p])) };
  },
}));

const { GreekComparison } = await import("./GreekComparison");
const hebrews = QUOTATIONS.find((q) => q.at.book_id === 58 && q.at.chapter === 10 && q.at.verse_start === 5)!;

let host: HTMLDivElement;
let root: Root;
const text = () => host.textContent ?? "";

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root.render(createElement(GreekComparison, { quotation: hebrews })));
});
afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
});

describe("comparing the Greek", () => {
  it("waits to be asked", () => {
    expect(text()).toBe("Compare the Septuagint");
  });

  it("marks what the two texts have alike, counts it, and says where the Septuagint has the passage", () => {
    act(() => host.querySelector("button")!.click());
    const marks = [...host.querySelectorAll("mark")].map((m) => m.textContent);
    expect(marks).toEqual(["Θυσίαν καὶ προσφορὰν οὐκ ἠθέλησας,", "Θυσίαν καὶ προσφορὰν οὐκ ἠθέλησας,"]);
    expect(text()).toContain("5 words of the New Testament's Greek, marked above, stand in the Septuagint too");
    expect(text()).toContain("Psalms 39:7-9");
    expect(text()).toContain("Psalms 40:6-8 in English Bibles");
  });

  it("gives Brenton's English for those who do not read the Greek", () => {
    act(() => host.querySelector("button")!.click());
    expect(text()).toContain("Brenton's EnglishSacrifice and offering thou wouldest not; but a body hast thou prepared me");
  });

  it("begins from the Textus Receptus and changes edition", () => {
    act(() => host.querySelector("button")!.click());
    const select = host.querySelector("select")!;
    expect([...select.options].map((o) => o.text)).toEqual(["Textus Receptus", "Westcott-Hort"]);
    act(() => {
      select.value = "21";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(text()).toContain("Not in this edition of the Greek");
    expect(host.querySelector("mark")).toBeNull();
    expect(host.querySelector("select")).not.toBeNull();
  });
});

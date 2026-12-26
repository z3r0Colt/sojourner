import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Book, Passage, PassageRef } from "../../api/types";
import { refKey } from "../../lib/passage";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const BOOKS = Array.from({ length: 66 }, (_, i) => ({ id: i + 1, name: `Book ${i + 1}`, short_name: `B${i + 1}` })) as unknown as Book[];
vi.mock("../../api/queries", () => ({
  useBooks: () => ({ data: BOOKS }),
  usePassages: (refs: PassageRef[]) => {
    const data = refs.map((ref) => ({ ref, verses: [{ verse: ref.verse_start, text: `words of ${refKey(ref)}` }] })) as unknown as Passage[];
    return { data, byKey: new Map(data.map((p) => [refKey(p.ref), p])) };
  },
  useTranslations: () => ({ data: [] }),
  usePassagesIn: () => ({ data: undefined, byKey: new Map() }),
}));
vi.mock("../sermons/StudyActions", () => ({ SendToSermonButton: () => null }));

const { QuotationsView } = await import("./QuotationsView");
const { PaneContext } = await import("../../workspace/PaneContext");
const { useWorkspaceStore } = await import("../../state/workspaceStore");

const PANE = "pane-under-test";
let host: HTMLDivElement;
let root: Root;

const text = () => host.textContent ?? "";
const params = () => useWorkspaceStore.getState().panes[0].params;
const press = (el: Element | null | undefined) => act(() => void el!.dispatchEvent(new MouseEvent("click", { bubbles: true })));
const button = (name: string) => [...host.querySelectorAll("button")].find((b) => b.textContent?.startsWith(name));

beforeEach(() => {
  useWorkspaceStore.setState({
    panes: [{ id: PANE, kind: "quotations", params: { bookId: null, partnerId: null }, linkGroup: null, history: [], future: [] }] as never,
    focusedPaneId: PANE,
    ready: true,
  });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root.render(createElement(PaneContext.Provider, { value: { id: PANE, isFocused: true, width: 1100, height: 800 } }, createElement(QuotationsView))));
});
afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
});

describe("the Quotations page", () => {
  it("opens on every book, and says that allusions are apart", () => {
    expect(button("Book 19")).toBeDefined();
    expect(button("Book 66")).toBeDefined();
    expect(button("Book 8")).toBeUndefined();
    expect(text()).toContain("quotations only");
    expect(text()).toContain("see Allusions");
    expect(host.querySelector("ol")).toBeNull();
  });

  it("shows a book's quotations from its button, then those with one other book", () => {
    press(button("Book 19"));
    expect(params()).toEqual({ bookId: 19, partnerId: null });
    expect(text()).toContain("Every quotation of Book 19");
    expect(text()).toContain("words of 58:1:13:13");
    press(button("Book 58"));
    expect(params()).toEqual({ bookId: 19, partnerId: 58 });
    expect(text()).toContain("Book 19 in Book 58");
    expect(text()).not.toContain("words of 40:22:44:44");
    press(button("Book 58"));
    expect(params()).toEqual({ bookId: 19, partnerId: null });
  });

  it("offers the Septuagint for as many as follow the Septuagint", () => {
    press(button("Book 58"));
    press(button("Book 24"));
    const compare = host.querySelectorAll("ol [aria-expanded]");
    expect(compare).toHaveLength(1);
    press(compare[0]);
    expect(text()).toContain("Book 24 38:31-34");
  });

  it("answers the ring: a book, a ribbon, and the same book again to let go", () => {
    press(host.querySelector('[data-book="58"]'));
    expect(params()).toEqual({ bookId: 58, partnerId: null });
    press(host.querySelector('[data-ribbon="19:58"]'));
    expect(params()).toEqual({ bookId: 58, partnerId: 19 });
    expect(text()).toContain("Book 19 in Book 58");
    press(host.querySelector('[data-book="58"]'));
    press(host.querySelector('[data-book="58"]'));
    expect(params()).toEqual({ bookId: null, partnerId: null });
  });

  it("turns to the allusions, keeps the book, and shows only the book asked for", () => {
    press(button("Book 66"));
    press(button("Allusions"));
    expect(params()).toEqual({ bookId: 66, partnerId: null, allusions: true });
    expect(text()).toContain("Every allusion in Book 66");
    expect(host.querySelector("h1")?.textContent).toBe("Allusions");
    // Revelation 1:13 takes up Daniel and Ezekiel together.
    expect(text()).toContain("words of 27:7:13:13");
    expect(text()).toContain("words of 26:1:26:26");
    press(button("Book 27"));
    expect(params()).toEqual({ bookId: 66, partnerId: 27, allusions: true });
    expect(text()).toContain("words of 27:7:13:13");
    expect(text()).not.toContain("words of 26:1:26:26");
    expect(text()).not.toContain("Compare the Septuagint");
    press(button("Quotations"));
    expect(host.querySelector("h1")?.textContent).toBe("Quotations");
    expect(params()).toEqual({ bookId: 66, partnerId: null });
  });

  it("goes back through the pane's history", () => {
    press(button("Book 19"));
    act(() => useWorkspaceStore.getState().goBack(PANE));
    expect(params()).toEqual({ bookId: null, partnerId: null });
    expect(text()).toContain("Old Testament, quoted");
  });
});

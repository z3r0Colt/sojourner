import { describe, expect, it } from "vitest";
import { alikeWords, greekWords } from "./alikeWords";

const marked = (a: string, b: string) => {
  const [x, y] = [greekWords(a), greekWords(b)];
  const alike = alikeWords(x, y);
  return { a: x.filter((_, i) => alike.a.has(i)).join(" "), b: y.filter((_, i) => alike.b.has(i)).join(" ") };
};

describe("alikeWords", () => {
  it("passes over accents, points, elision and a nu that comes and goes", () => {
    expect(marked("ἐπʼ αὐτῷ ἔθνη ἐλπιοῦσι,", "ἐπ᾽ αὐτῷ ἔθνη ἐλπιοῦσιν.").b).toBe("ἐπ᾽ αὐτῷ ἔθνη ἐλπιοῦσιν.");
    expect(marked("διαπαντὸς σύγκαμψον", "διὰ παντὸς σύγκαμψον").b).toBe("διὰ παντὸς σύγκαμψον");
    expect(marked("τὴν σκηνὴν Δαυὶδ", "τὴν σκηνὴν Δαβὶδ").b).toBe("τὴν σκηνὴν Δαβὶδ");
  });

  it("finds words turned about (Isaiah 65:2 in Romans 10:21)", () => {
    const { b } = marked("Ἐξεπέτασα τὰς χεῖράς μου ὅλην τὴν ἡμέραν πρὸς λαὸν", "λέγει, ὅλην τὴν ἡμέραν ἐξεπέτασα τὰς χεῖράς μου πρὸς λαὸν");
    expect(b).toBe("ὅλην τὴν ἡμέραν ἐξεπέτασα τὰς χεῖράς μου πρὸς λαὸν");
  });

  it("does not mark a small word met by chance, but does one in its place", () => {
    expect(marked("καὶ εἶπε Κύριος", "γέγραπται γὰρ καὶ πάλιν")).toEqual({ a: "", b: "" });
    expect(marked("ἡ καρδία πόρρω καὶ μάτην σέβονται", "ἡ καρδία μακρὰν καὶ ἰδοὺ σέβονται").b).toBe("ἡ καρδία καὶ σέβονται");
  });

  it("uses a word once", () => {
    const alike = alikeWords(["ἔθνεσιν"], ["ἔθνεσιν", "ἔθνεσιν"]);
    expect(alike.a.size).toBe(1);
    expect(alike.b.size).toBe(1);
  });

  it("marks nothing against no words", () => {
    expect(alikeWords(greekWords("φωνὴ βοῶντος"), greekWords("")).a.size).toBe(0);
  });
});

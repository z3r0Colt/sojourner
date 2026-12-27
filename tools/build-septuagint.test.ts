import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { alikeWords, greekWords } from "../src/features/quotations/alikeWords";
import { buildQuotations } from "./build-quotations.mjs";
import { buildSeptuagint, septuagintFile, septuagintPlace } from "./build-septuagint.mjs";

/** The SBL Greek New Testament, as MorphGNT has it, by "book.chapter.verse"
 * with Matthew book 1. */
const testament = new Map<string, string[]>();
for (const file of readdirSync("reference/morphology/greek").filter((f) => f.endsWith("-morphgnt.txt"))) {
  for (const line of readFileSync(`reference/morphology/greek/${file}`, "utf8").split(/\r?\n/)) {
    const [place, , , word] = line.split(" ");
    if (!word) continue;
    const key = [place.slice(0, 2), place.slice(2, 4), place.slice(4)].map(Number).join(".");
    testament.set(key, [...(testament.get(key) ?? []), word]);
  }
}
const NEW = "Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet".split(" ");
function greekOf(ref: string): string[] {
  const [osis, chapter, range] = ref.split(".");
  const [first, last = first] = range.split("-").map(Number);
  const words: string[] = [];
  for (let v = first; v <= last; v++) words.push(...(testament.get(`${NEW.indexOf(osis) + 1}.${chapter}.${v}`) ?? []));
  return words;
}

describe("septuagint.json", () => {
  it("is what Brenton's text gives (else run node tools/build-septuagint.mjs)", () => {
    // A Windows checkout has the file's lines end in \r\n.
    expect(readFileSync("src/features/quotations/septuagint.json", "utf8").replace(/\r\n/g, "\n")).toBe(septuagintFile());
  });

  it("finds a verse where the Septuagint has it", () => {
    expect(septuagintPlace("Joel", 2, 28)).toEqual([3, 1]);
    expect(septuagintPlace("Exod", 22, 28)).toEqual([22, 27]);
    expect(septuagintPlace("Jer", 31, 31)).toEqual([38, 31]);
    expect(septuagintPlace("Ps", 16, 8)).toEqual([15, 8]);
    expect(septuagintPlace("Ps", 40, 6)).toEqual([39, 7]);
    expect(septuagintPlace("Ps", 51, 4)).toEqual([50, 6]);
    expect(septuagintPlace("Ps", 10, 7)).toEqual([9, 28]);
    expect(septuagintPlace("Ps", 116, 10)).toEqual([115, 1]);
    expect(septuagintPlace("Isa", 40, 3)).toEqual([40, 3]);
  });

  it("has Brenton's English for the same verses, divided as the Greek is", () => {
    const passages = buildSeptuagint();
    for (const { english } of Object.values(passages)) expect(english).toMatch(/^[A-Za-z][^\\]+[.,:;?]$/);
    expect(passages["Isa.6.9"].english).toMatch(/^And he said, Go, and say to this people, Ye shall hear indeed/);
    expect(passages["Ps.34.12-16"].english).toMatch(/to destroy their memorial from the earth\.$/);
    expect(passages["Ps.40.6-8"].english).toContain("a body hast thou prepared me");
    expect(passages["Jer.31.31-34"].english).toContain("I will make a new covenant");
  });

  it("has for every quotation the verse the New Testament quotes", () => {
    const passages = buildSeptuagint();
    const few = buildQuotations()
      .quotations.filter((q) => q.lxx)
      .flatMap((q) => q.from.map((ref) => ({ ref, at: q.at, alike: alikeWords(greekWords(passages[ref].text), greekOf(q.at)).b.size })))
      .filter((p) => p.alike < 4)
      .map((p) => `${p.at} < ${p.ref}: ${p.alike}`);
    // Each of these is a line or less, or put in the writer's own words.
    expect(few).toEqual([
      "Luke.8.10 < Isa.6.9: 1",
      "Rom.10.11 < Isa.28.16: 3",
      "Rom.12.19 < Deut.32.35: 1",
      "2Cor.4.13 < Ps.116.10: 3",
      "Gal.3.13 < Deut.21.23: 3",
      "Heb.10.30 < Deut.32.35: 1",
    ]);
  });
});

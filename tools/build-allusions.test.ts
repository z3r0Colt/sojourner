import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { allusionsFile, buildAllusions, readLine } from "./build-allusions.mjs";
import { buildQuotations } from "./build-quotations.mjs";

const short = (line: string) =>
  readLine(line).map(({ at, from }) => [at, ...from].map((p) => `${p.book} ${p.chapter}:${p.first}${p.last > p.first ? `-${p.last}` : ""}`).join(" < "));

describe("readLine", () => {
  it("carries the book on, and reads lists, ranges and following verses", () => {
    expect(short("Rev 6:2 Zech 1:8; 6:2f,6")).toEqual(["Rev 6:2 < Zech 1:8 < Zech 6:2-3 < Zech 6:6"]);
    expect(short("Rev 21:23-26 Isa 60:1ff,6")).toEqual(["Rev 21:23-26 < Isa 60:1-3 < Isa 60:6"]);
    expect(short("Rev 11:18 Ps 2:1 Heb,5; 46:6 Heb")).toEqual(["Rev 11:18 < Ps 2:1 < Ps 2:5 < Ps 46:6"]);
  });

  it("gives each of several verses its own", () => {
    expect(short("Heb 7:4,6ff Gen 14:17ff")).toEqual(["Heb 7:4 < Gen 14:17-20", "Heb 7:6-8 < Gen 14:17-20"]);
  });
});

describe("allusions.json", () => {
  const { allusions, setAside } = buildAllusions();
  const from = (at: string) => allusions.find((a) => a.at === at)?.from;

  it("is what the list gives (else run node tools/build-allusions.mjs)", () => {
    // A Windows checkout has the file's lines end in \r\n.
    expect(readFileSync("src/features/quotations/allusions.json", "utf8").replace(/\r\n/g, "\n")).toBe(allusionsFile());
  });

  it("has what the quotations set aside as the writer's own words", () => {
    const { setAside: notQuoted } = buildQuotations();
    const own = notQuoted.filter(([, , why]) => !["a likeness", "quotes Luke"].includes(why)).map(([at]) => at);
    expect(own.length).toBeGreaterThan(5);
    const verses = new Set(
      allusions.flatMap(({ at }) => {
        const [book, chapter, range] = at.split(".");
        const [first, last = first] = range.split("-").map(Number);
        return Array.from({ length: last - first + 1 }, (_, i) => `${book}.${chapter}.${first + i}`);
      }),
    );
    expect(own.filter((at) => !verses.has(at))).toEqual([]);
  });

  it("has no quotation", () => {
    expect(from("Heb.1.5")).toBeUndefined();
    expect(from("Matt.24.15")).toBeUndefined();
  });

  it("puts right the printed list's slips", () => {
    expect(from("Rev.1.5")).toContain("Ps.89.27");
    expect(from("John.1.51")).toEqual(["Gen.28.12"]);
    expect(from("Matt.21.15")).toEqual(["Ps.118.25"]);
  });

  it("leaves out what was read and set aside, and says why", () => {
    expect(allusions.flatMap((a) => a.from)).not.toContain("Amos.4.13");
    expect(setAside.every(([, why]) => why.length > 0)).toBe(true);
  });
});

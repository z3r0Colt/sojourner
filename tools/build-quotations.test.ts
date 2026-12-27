import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildQuotations, quotationsFile, readNote } from "./build-quotations.mjs";

describe("readNote", () => {
  it("tells the passage quoted from one only added", () => {
    expect(readNote("Micah 5:2; see also 2 Samuel 5:2.")).toEqual({ from: ["Mic.5.2"], also: ["2Sam.5.2"], lxx: false });
    expect(readNote("See Psalms 2:9 (see also LXX).")).toEqual({ from: [], also: ["Ps.2.9"], lxx: true });
  });

  it("does not take the verse's own \"see\" for the note's", () => {
    const note = "Literally And all flesh will see God’s salvation; Isaiah 40:3–5 (see also LXX)";
    expect(readNote(note)).toEqual({ from: ["Isa.40.3-5"], also: [], lxx: true });
  });

  it("reads a list that names its book once", () => {
    expect(readNote("Literally Expel the evil from among you; Deuteronomy 13:5, 17:7, and 24:7").from).toEqual(["Deut.13.5", "Deut.17.7", "Deut.24.7"]);
    expect(readNote("Leviticus 18:5; see also Ezekiel 20:11, 13, and 21.").also).toEqual(["Ezek.20.11", "Ezek.20.13", "Ezek.20.21"]);
    expect(readNote("Exodus 21:24; Leviticus 24:20").from).toEqual(["Exod.21.24", "Lev.24.20"]);
  });

  it("marks the Septuagint only where the note is about the quotation", () => {
    expect(readNote("Isaiah 52:11; see also Ezekiel 20:34, including LXX.").lxx).toBe(false);
    expect(readNote("Deuteronomy 32:43 (see DSS and LXX)").lxx).toBe(true);
  });
});

describe("quotations.json", () => {
  it("is what the BSB's notes give (else run node tools/build-quotations.mjs)", () => {
    // A Windows checkout has the file's lines end in \r\n.
    expect(readFileSync("src/features/quotations/quotations.json", "utf8").replace(/\r\n/g, "\n")).toBe(quotationsFile());
  });

  it("counts a quotation once, and leaves a likeness out", () => {
    const { quotations, setAside } = buildQuotations();
    expect(quotations.filter((q) => q.at === "Heb.1.5")).toHaveLength(2);
    expect(quotations.some((q) => q.at.startsWith("Rev.1."))).toBe(false);
    expect(setAside.some(([at]) => at === "Rev.1.13")).toBe(true);
  });

  it("marks the two the King James has and the BSB's text leaves out", () => {
    const { quotations } = buildQuotations();
    expect(quotations.filter((q) => q.kjv).map((q) => q.at)).toEqual(["Matt.27.35", "Mark.15.28"]);
  });
});

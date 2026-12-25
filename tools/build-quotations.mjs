// Builds src/features/quotations/quotations.json: every place the New
// Testament quotes the Old, and what it quotes.
//
//   node tools/build-quotations.mjs
//
// The source is the Berean Standard Bible's own footnotes (public domain),
// already in bibles/usfm/BSB. The cross references could not serve: they
// carry votes, and nothing that tells a quotation from an echo.
//
// The BSB marks the two differently. A quotation's note opens with the
// reference ("Psalms 2:7"); a likeness is "See Psalms 2:7". So:
//
//   * a note that names its source outright is a quotation, unless the verse
//     neither sets the words apart nor says whose they are (NOT_QUOTED);
//   * a "See" note is not, unless the verse itself says it is quoting
//     (QUOTED_ALL_THE_SAME).
//
// A list entry whose note is gone stops the build, and the test beside this
// file fails when quotations.json is not what the BSB now gives, so a new
// edition cannot slip a quotation in or out unseen. `--aside` prints every
// note set aside, and why.
//
// The page reads this file from the app's own bundle and not from content.db:
// it is a few kilobytes, and a new table would mean uploading the web app's
// whole content again.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BSB = join(ROOT, "bibles", "usfm", "BSB");
const OUT = join(ROOT, "src", "features", "quotations", "quotations.json");

// USFM code, the name the BSB's notes use, the app's `osis_code`.
const BOOKS = `
GEN Genesis Gen|EXO Exodus Exod|LEV Leviticus Lev|NUM Numbers Num|DEU Deuteronomy Deut|JOS Joshua Josh|JDG Judges Judg
RUT Ruth Ruth|1SA 1_Samuel 1Sam|2SA 2_Samuel 2Sam|1KI 1_Kings 1Kgs|2KI 2_Kings 2Kgs|1CH 1_Chronicles 1Chr|2CH 2_Chronicles 2Chr
EZR Ezra Ezra|NEH Nehemiah Neh|EST Esther Esth|JOB Job Job|PSA Psalms Ps|PRO Proverbs Prov|ECC Ecclesiastes Eccl
SNG Song_of_Solomon Song|ISA Isaiah Isa|JER Jeremiah Jer|LAM Lamentations Lam|EZK Ezekiel Ezek|DAN Daniel Dan|HOS Hosea Hos
JOL Joel Joel|AMO Amos Amos|OBA Obadiah Obad|JON Jonah Jonah|MIC Micah Mic|NAM Nahum Nah|HAB Habakkuk Hab|ZEP Zephaniah Zeph
HAG Haggai Hag|ZEC Zechariah Zech|MAL Malachi Mal|MAT Matthew Matt|MRK Mark Mark|LUK Luke Luke|JHN John John|ACT Acts Acts
ROM Romans Rom|1CO 1_Corinthians 1Cor|2CO 2_Corinthians 2Cor|GAL Galatians Gal|EPH Ephesians Eph|PHP Philippians Phil
COL Colossians Col|1TH 1_Thessalonians 1Thess|2TH 2_Thessalonians 2Thess|1TI 1_Timothy 1Tim|2TI 2_Timothy 2Tim|TIT Titus Titus
PHM Philemon Phlm|HEB Hebrews Heb|JAS James Jas|1PE 1_Peter 1Pet|2PE 2_Peter 2Pet|1JN 1_John 1John|2JN 2_John 2John
3JN 3_John 3John|JUD Jude Jude|REV Revelation Rev`
  .trim()
  .split(/[|\n]/)
  .map((row) => row.split(" "))
  .map(([usfm, name, osis], i) => ({ usfm, name: name.replaceAll("_", " "), osis, old: i < 39 }));
/** The app's `osis_code`s, in the Bible's order. */
export const bookCodes = () => BOOKS.map((b) => b.osis);
const byUsfm = new Map(BOOKS.map((b) => [b.usfm, b]));
const byName = new Map(BOOKS.map((b) => [b.name, b]));

/** Notes that name a source outright, on verses that do not quote: the words
 * are taken up into the writer's own, or the event is retold. They are among
 * the allusions (build-allusions.mjs). */
const NOT_QUOTED = {
  "Matt.27.43": "the mockers' own words, though the psalm's",
  "Luke.1.17": "Gabriel speaks in Malachi's words without citing him",
  "Phil.2.15": "Paul's own sentence, in Moses' words",
  "Heb.3.5": "said of Moses, not cited",
  "Heb.7.1": "Genesis retold",
  "Heb.12.12": "the writer's own charge, in Isaiah's words",
  "Heb.12.13": "the writer's own charge, in the words of Proverbs",
  "1Pet.2.10": "Peter's own sentence, in Hosea's words",
  "1Pet.2.24 Isa.53.4": "Peter's own sentence, in Isaiah's words",
  "Rev.2.27": "Christ's promise, in the psalm's words",
};

/** "See" notes on verses that do say they quote, and why each is counted. */
const QUOTED_ALL_THE_SAME = {
  "Matt.24.15": "the words are given as Daniel's",
  "Matt.27.10": "what was spoken through Jeremiah",
  "John.15.25": "what is written in their Law",
  "Acts.3.23": "Moses' words, going on from verse 22",
  "Acts.13.22": "God's own testimony of David",
  "Rom.10.7": "the quotation of verse 6 going on",
  "Rom.11.8": "as it is written",
  "2Cor.6.18": "says the Lord Almighty",
  "Gal.3.8": "the Scripture foretold the gospel to Abraham",
};

/** Where a quotation begins, when it began before the verse its note is on:
 * the BSB sets the note at the quotation's end. */
const BEGINS = {
  "Matt.4.16": 15, "Matt.10.36": 35, "Matt.12.21": 18, "Matt.13.15": 14, "Matt.15.9": 8, "Matt.19.19": 18, "Matt.27.10": 9,
  "Mark.7.7": 6, "Mark.10.8": 7, "Mark.12.11": 10, "Mark.12.30": 29,
  "Luke.3.6": 4, "Luke.4.11": 10, "Luke.4.19": 18, "Luke.20.43": 42,
  "Acts.2.21": 17, "Acts.2.28": 25, "Acts.2.35": 34, "Acts.4.26": 25, "Acts.7.7": 6, "Acts.7.28": 27, "Acts.7.34": 33,
  "Acts.7.43": 42, "Acts.7.50": 49, "Acts.8.33": 32, "Acts.15.18": 16, "Acts.28.27": 26,
  "Rom.3.12": 10, "Rom.3.17": 15, "Rom.4.8": 7, "Rom.9.28": 27, "Rom.11.10": 9, "Rom.11.27": 26,
  "Eph.6.3": 2,
  "Heb.1.9": 8, "Heb.1.12": 10, "Heb.2.8": 6, "Heb.3.11": 7, "Heb.8.12": 8, "Heb.10.7": 5, "Heb.10.38": 37, "Heb.12.6": 5,
  "1Pet.1.25": 24, "1Pet.3.12": 10,
};

/** Quotations the BSB does not mark as such, by the verse they come after or
 * stand in. `kjv` is one its text leaves out and the King James has, with
 * the Greek text behind it: a reader of the King James sees a quotation
 * there, so it is counted, and labelled. */
const ALSO_QUOTED = {
  // The note on Hebrews 4:3 says "also in verse 5".
  "Heb.4.5": { at: "Heb.4.5", from: ["Ps.95.11"] },
  "Matt.27.35": { at: "Matt.27.35", from: ["Ps.22.18"], kjv: true },
  "Mark.15.27": { at: "Mark.15.28", from: ["Isa.53.12"], kjv: true },
};

const oldNames = BOOKS.filter((b) => b.old).map((b) => b.name).join("|");
const VERSES = String.raw`\d+(?:–\d+)?`;
const REFERENCE = new RegExp(String.raw`\b(${oldNames}) (\d+:${VERSES}(?:,? (?:and )?(?:\d+:)?${VERSES}(?![\d:]| [A-Z]))*)`, "g");

const SEE = new RegExp(String.raw`\bsee (?:also )?(?:LXX for |verse \d+ and )?(?=(?:${oldNames}) \d)`, "i");

/** Every Old Testament passage a stretch of a note names, as "Ps.14.1-3".
 * "Deuteronomy 13:5, 17:7" and "1 Kings 19:10, 14" each name two. */
function references(text) {
  const found = [];
  for (const [, name, list] of text.matchAll(REFERENCE)) {
    let chapter;
    for (const [, c, first, last] of list.matchAll(/(?:(\d+):)?(\d+)(?:–(\d+))?/g)) {
      chapter = c ?? chapter;
      found.push(`${byName.get(name).osis}.${chapter}.${first}${last ? `-${last}` : ""}`);
    }
  }
  return found;
}

/** The words of a verse in the King James, or nothing if it has no such verse. */
function kingJames(ref) {
  const [osis, chapter, verse] = ref.split(".");
  const xml = readFileSync(join(ROOT, "bibles", "King James Version (1769).xml"), "utf8");
  const inside = (text, tag, attribute, n) => new RegExp(`<${tag}[^>]*${attribute}="${n}"[^>]*>([\\s\\S]*?)</${tag}>`).exec(text)?.[1] ?? "";
  const book = inside(xml, "BIBLEBOOK", "bnumber", BOOKS.findIndex((b) => b.osis === osis) + 1);
  return inside(inside(book, "CHAPTER", "cnumber", chapter), "VERS", "vnumber", verse);
}

/** Splits a note into what it says the verse quotes and what it only adds
 * ("Micah 5:2; see also 2 Samuel 5:2"). */
export function readNote(note) {
  // "See" only where a passage follows it: "all flesh will see God's
  // salvation" (Luke 3:6) is the verse.
  const see = SEE.exec(note);
  const named = see ? note.slice(0, see.index) : note;
  const added = see ? note.slice(see.index) : "";
  // "(see also LXX)" is about the quotation; "Ezekiel 20:34, including LXX"
  // is about the other passage.
  const lxx = /\bsee (?:also |DSS and )?LXX/i.test(note);
  return { from: references(named), also: references(added), lxx };
}

/** Each book's verses, as [osis, chapter, verse, raw text]. */
export function readBible() {
  const verses = [];
  for (const file of readdirSync(BSB).filter((f) => f.endsWith(".usfm")).sort()) {
    const book = byUsfm.get(file.slice(3, 6));
    let chapter = 0;
    for (const part of readFileSync(join(BSB, file), "utf8").split(/(?=\\[cv] \d+)/)) {
      const [, marker, number] = /^\\([cv]) (\d+)/.exec(part) ?? [];
      if (marker === "c") chapter = Number(number);
      else if (marker === "v") verses.push([book, chapter, Number(number), part]);
    }
  }
  return verses;
}

export function buildQuotations() {
  const bible = readBible();
  const exists = new Set(bible.map(([book, c, v]) => `${book.osis}.${c}.${v}`));
  const unused = new Set([...Object.keys(NOT_QUOTED), ...Object.keys(QUOTED_ALL_THE_SAME), ...Object.keys(BEGINS)]);
  const quotations = [];
  const setAside = [];

  for (const [book, chapter, verse, text] of bible) {
    if (book.old) continue;
    const here = `${book.osis}.${chapter}.${verse}`;
    for (const [, note] of text.matchAll(/\\f \+ \\fr \S+ \\ft (.*?)\\f\*/gs)) {
      const { from, also, lxx } = readNote(note);
      if (from.length + also.length === 0 || ALSO_QUOTED[here]?.kjv) continue;
      const key = [`${here} ${from[0]}`, here].find((k) => k in NOT_QUOTED);
      if (from.length > 0 && key) {
        unused.delete(key);
        setAside.push([here, note, NOT_QUOTED[key]]);
        continue;
      }
      const counted = from.length === 0 && here in QUOTED_ALL_THE_SAME;
      if (from.length === 0 && !counted) {
        setAside.push([here, note, here === "1Tim.5.18" ? "quotes Luke" : "a likeness"]);
        continue;
      }
      if (counted) unused.delete(here);
      const begins = BEGINS[here];
      if (begins) unused.delete(here);
      quotations.push({
        at: begins ? `${book.osis}.${chapter}.${begins}-${verse}` : here,
        from: counted ? also : from,
        ...(!counted && also.length > 0 && { also }),
        ...(lxx && { lxx }),
      });
    }
    if (here in ALSO_QUOTED) quotations.push(ALSO_QUOTED[here]);
  }

  if (unused.size > 0) throw new Error(`no such note: ${[...unused].join(", ")}`);
  for (const { at } of quotations.filter((q) => q.kjv)) {
    if (!/fulfilled/.test(kingJames(at))) throw new Error(`not in the King James: ${at}`);
  }
  for (const ref of quotations.flatMap((q) => [...(q.kjv ? [] : [q.at]), ...q.from, ...(q.also ?? [])])) {
    const [osis, chapter, range] = ref.split(".");
    const [first, last = first] = range.split("-").map(Number);
    if (last < first) throw new Error(`backwards: ${ref}`);
    for (let v = first; v <= last; v++) if (!exists.has(`${osis}.${chapter}.${v}`)) throw new Error(`no such verse: ${ref}`);
  }
  return { quotations, setAside };
}

/** The file's text: a quotation to a line, so a change to one reads as one. */
export const quotationsFile = () => `[\n${buildQuotations().quotations.map((q) => `  ${JSON.stringify(q)}`).join(",\n")}\n]\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(OUT, quotationsFile());
  const { quotations, setAside } = buildQuotations();
  console.log(`${quotations.length} quotations; ${setAside.length} notes set aside`);
  if (process.argv.includes("--aside")) for (const row of setAside) console.log(row.join(" | "));
}

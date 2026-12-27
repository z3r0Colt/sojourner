// Builds src/features/quotations/allusions.json: where the New Testament
// takes up the Old Testament's words without quoting it.
//
//   node tools/build-allusions.mjs
//
// The source is Westcott and Hort's list (reference/westcott-hort), which
// has quotations and allusions together. The quotations are the BSB's
// (build-quotations.mjs), so what it counts as quoted is left out here, and
// nothing is in both.
//
// No list of allusions is beyond question, so each reference was checked
// against a second witness, the cross references in reference/crossrefs.
// Those the cross references do not have (some 300) were read, verse beside
// verse, and the ones a reader of an English Bible could not follow, or
// would learn nothing from, are in SET_ASIDE with the reason. An entry there or in CORRECTED that no longer
// matches stops the build, and the test beside this file fails when
// allusions.json is not what this gives.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { bookCodes, buildQuotations, readBible } from "./build-quotations.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LIST = join(ROOT, "reference", "westcott-hort", "quotations.txt");
const OUT = join(ROOT, "src", "features", "quotations", "allusions.json");

/** Slips in the printed list, and one verse numbered otherwise in English. */
const CORRECTED = {
  // "He has answered me", for the children's "Hosanna", which is verse 25's.
  "Matt 21:15 Ps 118:5": "Matt 21:15 Ps 118:25",
  // The abomination of desolation. Mark 13:14 has it right.
  "Matt 24:15 Dan 9:17; 12:11": "Matt 24:15 Dan 9:27; 12:11",
  "John 1:52 Gen 28:12": "John 1:51 Gen 28:12",
  // The verse is wanting. Acts 20:32, on the same words, has it.
  "Eph 1:18 Deut 33:f": "Eph 1:18 Deut 33:3f",
  // The faithful witness, the firstborn and the loosing from sins are verse 5's.
  "Rev 1:4 Ps 89:37": "Rev 1:5 Ps 89:37",
  "Rev 1:4 Ps 89:27": "Rev 1:5 Ps 89:27",
  "Rev 1:4 Ps 130:8; Isa 40:2": "Rev 1:5 Ps 130:8; Isa 40:2",
};

/** Read, and left out. */
const SET_ASIDE = {
  "the likeness is in the Septuagint's Greek, and not in an English Old Testament": `
    Matt 24:10 Dan 11:41 | Luke 1:15 1Sam 1:11 | Luke 21:24 Zech 12:3 | Acts 7:42 Jer 7:18 | Jas 5:3 Prov 16:27 | Jas 5:6 Hos 1:6
    Jas 5:6 Prov 3:34 | 1Pet 2:9 Exod 23:22 | 2Cor 9:7 Prov 22:8 | Eph 6:4 Isa 50:5 | Eph 6:4 Prov 2:2 | Eph 6:4 Prov 2:5
    Heb 8:2 Num 24:6 | Rev 6:15 Ps 48:4 | Rev 6:15 Isa 34:12 | Rev 9:20 Dan 5:3 | Rev 11:2 Zech 12:3 | Rev 11:7 Dan 7:7-8
    Rev 13:7 Dan 7:8 | Rev 18:9 Ps 48:4`,
  "only the title is shared: Lord God Almighty": `
    2Cor 6:18 Amos 4:13 | Rev 1:8 Amos 4:13 | Rev 4:8 Amos 4:13 | Rev 11:17 Amos 4:13 | Rev 15:3 Amos 4:13 | Rev 16:7 Amos 4:13
    Rev 16:14 Amos 4:13 | Rev 19:6 Amos 4:13 | Rev 19:15 Amos 4:13 | Rev 21:22 Amos 4:13`,
  "only the title is shared: the servant of God": "Rev 15:3 Josh 14:7",
  "He who sits on the throne, again: it is given at Revelation 4:2": `
    Rev 4:9-10 Ps 47:8 | Rev 4:9-10 Isa 6:1 | Rev 5:1 Ps 47:8 | Rev 5:1 Isa 6:1 | Rev 5:7 Ps 47:8 | Rev 5:7 Isa 6:1 | Rev 5:13 Ps 47:8 | Rev 5:13 Isa 6:1 | Rev 6:16 Ps 47:8
    Rev 6:16 Isa 6:1 | Rev 7:10 Ps 47:8 | Rev 7:10 Isa 6:1 | Rev 7:15 Ps 47:8 | Rev 7:15 Isa 6:1 | Rev 19:4 Ps 47:8
    Rev 19:4 Isa 6:1 | Rev 21:5 Ps 47:8 | Rev 21:5 Isa 6:1`,
  "the words are of a garment: the leper's own law is Leviticus 14": "Matt 8:4 Lev 13:49 | Mark 1:44 Lev 13:49 | Luke 5:14 Lev 13:49 | Luke 17:14 Lev 13:49",
  "the law named is the tenth commandment, not the seventh": "Rom 7:7 Exod 20:14 | Rom 7:7 Deut 5:18",
  "it rests on a reading few Bibles follow": "Heb 12:3 Num 16:38 | Rev 15:6 Ezek 28:13 | Rev 18:3 Jer 51:49",
  "their own note calls the marking an error": "Luke 24:5 Isa 8:19",
  "little more than a word is shared": "Luke 1:35 Exod 13:12 | Acts 7:3 Gen 48:4 | Acts 7:44 Exod 25:1 | Jas 5:4 Deut 24:17 | Rev 6:10 Hos 4:1",
};

/** How far "ff." runs, where that is not two verses more. */
const RUNS_TO = { "Ps.110.1": 1, "Gen.14.17": 20 };

/** "13f", "17ff" and "1-4" as first and last verse. */
function verses(book, chapter, text) {
  const [, first, last, more] = /^(\d+)(?:-(\d+))?(f*)$/.exec(text) ?? [];
  if (!first) throw new Error(`not verses: ${book} ${chapter}:${text}`);
  const end = more === "ff" ? (RUNS_TO[`${book}.${chapter}.${first}`] ?? Number(first) + 2) : Number(first) + more.length;
  return { book, chapter: Number(chapter), first: Number(first), last: last ? Number(last) : end };
}

/** One line of the list as each place in the New Testament and what it takes up. */
export function readLine(line) {
  const [, book, chapter, places, rest] = /^(\w+) (\d+):(\S+) (.*)$/.exec(line);
  let old;
  const from = rest.split("; ").flatMap((part) => {
    const [, name, c, list] = /^(?:(\d?[A-Z]\w+) )?(\d+):(.*)$/.exec(part);
    old = name ?? old;
    return list.split(",").map((v) => verses(old, c, v.replace(/ (Heb|LXX|Chald)$/, "")));
  });
  return places.split(",").map((v) => ({ at: verses(book, chapter, v), from }));
}

const range = (p) => (p.last > p.first ? `${p.first}-${p.last}` : `${p.first}`);
const osis = (p) => `${p.book}.${p.chapter}.${range(p)}`;
const plain = (p) => `${p.book} ${p.chapter}:${range(p)}`;
const read = (ref) => verses(...ref.split("."));
const meet = (a, b) => a.book === b.book && a.chapter === b.chapter && a.first <= b.last && b.first <= a.last;

export function buildAllusions() {
  const unused = new Set(Object.keys(CORRECTED));
  const aside = new Map(Object.entries(SET_ASIDE).flatMap(([why, list]) => list.trim().split(/ \| |\n\s*/).map((pair) => [pair, why])));
  const unread = new Set(aside.keys());
  // What the BSB's notes add as like a quotation is shown with it already.
  const quoted = buildQuotations().quotations.map((q) => ({ at: read(q.at), from: [...q.from, ...(q.also ?? [])].map(read) }));

  const found = new Map();
  const setAside = [];
  let already = 0;
  let book;
  // A Windows checkout has the list's lines end in \r\n.
  for (const row of readFileSync(LIST, "utf8").trim().split(/\r?\n/)) {
    if (row.startsWith("# ")) {
      book = row.slice(2);
      continue;
    }
    const printed = `${book} ${row.replace(/ \*$/, "")}`;
    unused.delete(printed);
    for (const { at, from } of readLine(CORRECTED[printed] ?? printed)) {
      for (const passage of from) {
        const pair = `${plain(at)} ${plain(passage)}`;
        if (aside.has(pair)) {
          unread.delete(pair);
          setAside.push([pair, aside.get(pair)]);
        } else if (quoted.some((q) => meet(q.at, at) && q.from.some((ref) => meet(ref, passage)))) already++;
        else {
          // The verse's allusions in one row, whatever the phrase.
          const here = found.get(osis(at)) ?? { at, from: new Map() };
          found.set(osis(at), here);
          here.from.set(osis(passage), passage);
        }
      }
    }
  }
  if (unused.size + unread.size > 0) throw new Error(`not in the list: ${[...unused, ...unread].join(" | ")}`);

  const order = bookCodes();
  const exists = new Set(readBible().map(([b, c, v]) => `${b.osis}.${c}.${v}`));
  const place = (p) => order.indexOf(p.book) * 1e6 + p.chapter * 1e3 + p.first;
  const rows = [...found.values()].sort((a, b) => place(a.at) - place(b.at) || a.at.last - b.at.last);
  for (const p of rows.flatMap(({ at, from }) => [at, ...from.values()])) {
    for (let v = p.first; v <= p.last; v++) if (!exists.has(`${p.book}.${p.chapter}.${v}`)) throw new Error(`no such verse: ${osis(p)}`);
  }
  return { allusions: rows.map(({ at, from }) => ({ at: osis(at), from: [...from.keys()] })), setAside, already };
}

/** The file's text: a verse to a line, so a change to one reads as one. */
export const allusionsFile = () => `[\n${buildAllusions().allusions.map((a) => `  ${JSON.stringify(a)}`).join(",\n")}\n]\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(OUT, allusionsFile());
  const { allusions, setAside, already } = buildAllusions();
  const passages = allusions.reduce((n, a) => n + a.from.length, 0);
  console.log(`${allusions.length} verses alluding to ${passages} passages; ${setAside.length} set aside; ${already} are quotations`);
}

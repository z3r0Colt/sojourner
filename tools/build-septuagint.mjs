// Builds src/features/quotations/septuagint.json: the Septuagint's words, in
// Greek and in English, for every Old Testament passage behind a quotation the
// BSB's notes send to it.
//
//   node tools/build-septuagint.mjs
//
// The source is Brenton's Greek text (1851, public domain), already in
// bibles/usfm/LXX. The app has it as a translation too, but cannot be asked
// for these verses there: it is laid out by the Septuagint's own numbering in
// Exodus 22 and Joel, and leaves out Jeremiah 25-52, whose order is not the
// Hebrew's, and with it the longest quotation of all (Hebrews 8:8-12). So each
// passage is found here by where the Septuagint has it (`septuagintPlace`),
// and the test beside this file holds every one against the Greek New
// Testament that quotes it: a wrong verse would share no words with it.
//
// The English is Brenton's own, printed beside his Greek and numbered with it
// (reference/brenton/SOURCES.md). It is not in bibles/usfm, where every
// folder becomes a translation in the app.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildQuotations } from "./build-quotations.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "src", "features", "quotations", "septuagint.json");
const USFM = { Gen: "GEN", Exod: "EXO", Num: "NUM", Deut: "DEU", Ps: "PSA", Prov: "PRO", Isa: "ISA", Jer: "JER", Hos: "HOS", Joel: "JOL", Amos: "AMO", Hab: "HAB" };

/** Where each edition's books are. */
const FOLDER = { LXX: ["bibles", "usfm", "LXX"], BSB: ["bibles", "usfm", "BSB"], BRENTON: ["reference", "brenton"] };

/** A book's verses in one edition, as "chapter.verse" to its words. */
function readBook(edition, osis) {
  const code = USFM[osis];
  if (!code) throw new Error(`no USFM code for ${osis}`);
  const dir = join(ROOT, ...FOLDER[edition]);
  const file = readdirSync(dir).find((f) => f.endsWith(`-${code}.usfm`));
  const verses = new Map();
  let chapter = 0;
  for (const part of readFileSync(join(dir, file), "utf8").split(/(?=\\[cv] \d+)/)) {
    const [, marker, number] = /^\\([cv]) (\d+)/.exec(part) ?? [];
    if (marker === "c") chapter = Number(number);
    if (marker !== "v") continue;
    const words = part
      .replace(/^\\v \S+/, "")
      .replace(/\\(f|x) .*?\\\1\*/gs, "")
      .replace(/^\\(?:s\d?|r|d|ms\d?|cl|qa) .*$/gm, "")
      .replace(/\\\+?\w+\*?/g, "")
      .replace(/\s+/g, " ")
      .trim();
    verses.set(`${chapter}.${number}`, words);
  }
  return verses;
}

/** Where Brenton's English ends a verse at another word than his Greek: the
 * words at the end of the first verse that open the second in the Greek. */
const DIVIDED = {
  Isa: [["6.8", "6.9", "And he said, Go, and say to this people,"]],
  Ps: [["33.17", "33.18", "The righteous cried, and the Lord hearkened to them,"]],
};

const books = new Map();
const book = (edition, osis) => {
  const key = `${edition} ${osis}`;
  if (!books.has(key)) {
    const verses = readBook(edition, osis);
    for (const [before, after, words] of (edition === "BRENTON" && DIVIDED[osis]) || []) {
      if (!verses.get(before).endsWith(words)) throw new Error(`${osis} ${before} no longer ends "${words}"`);
      verses.set(before, verses.get(before).slice(0, -words.length).trim());
      verses.set(after, `${words} ${verses.get(after)}`);
    }
    books.set(key, verses);
  }
  return books.get(key);
};
const length = (edition, osis, chapter) => [...book(edition, osis).keys()].filter((k) => k.startsWith(`${chapter}.`)).length;

/** Where the Septuagint has a verse of the English Bible. */
export function septuagintPlace(osis, chapter, verse) {
  if (osis === "Exod" && chapter === 22) return [22, verse - 1];
  if (osis === "Joel" && chapter === 2 && verse > 27) return [3, verse - 27];
  if (osis === "Jer" && chapter === 31) return [38, verse];
  if (osis === "Jer" && chapter > 24) throw new Error(`Jeremiah ${chapter} stands elsewhere in the Septuagint: say where`);
  if (osis === "Ps") {
    // Psalms 9 and 10 are one in the Greek, and 116 is two.
    if (chapter === 10) return [9, verse + 21];
    if (chapter === 116) return verse < 10 ? [114, verse] : [115, verse - 9];
    if ([9, 114, 115, 147].includes(chapter)) throw new Error(`Psalm ${chapter} is divided otherwise in the Septuagint: say where`);
    const psalm = chapter < 9 || chapter > 147 ? chapter : chapter - 1;
    // A title counted as a verse, or two, puts the rest on by as many.
    return [psalm, verse + Math.max(0, length("LXX", osis, psalm) - length("BSB", osis, chapter))];
  }
  return [chapter, verse];
}

/** Each passage by its English reference: its Greek, Brenton's English for it,
 * and `at`, its place in the Septuagint where that is another. */
export function buildSeptuagint() {
  const passages = {};
  for (const ref of buildQuotations().quotations.filter((q) => q.lxx).flatMap((q) => q.from)) {
    const [osis, chapter, range] = ref.split(".");
    const [first, last = first] = range.split("-").map(Number);
    const places = [];
    for (let v = first; v <= last; v++) places.push(septuagintPlace(osis, Number(chapter), v));
    const wordsIn = (edition) =>
      places
        .map(([c, v]) => {
          const words = book(edition, osis).get(`${c}.${v}`);
          if (!words) throw new Error(`${edition} has no ${osis} ${c}:${v}, for ${ref}`);
          return words;
        })
        .join(" ");
    const [[c, from], [, to]] = [places[0], places.at(-1)];
    const at = `${osis}.${c}.${from}${to > from ? `-${to}` : ""}`;
    passages[ref] = { ...(at !== ref && { at }), text: wordsIn("LXX"), english: wordsIn("BRENTON") };
  }
  return passages;
}

/** The file's text, a passage to a line. */
export const septuagintFile = () =>
  `{\n${Object.entries(buildSeptuagint())
    .map(([ref, p]) => `  ${JSON.stringify(ref)}: ${JSON.stringify(p)}`)
    .join(",\n")}\n}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(OUT, septuagintFile());
  console.log(`${Object.keys(buildSeptuagint()).length} passages`);
}

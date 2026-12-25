"""Builds a Guided study course from its Markdown (docs/courses-plan.md).

The course is written in the Reformed Doctrine course's template (the
`reformed-institute-module` skill): tracks of modules, each module four
lessons of twelve parts and an assessment, each track closed by an
examination. The Markdown is the source. This reads it, checks it, and
writes what the app loads:

  reference/courses/<course>/*.md     the course, in one file or several
                                      (read in name order, as one text)
  reference/courses/<course>/ids.json every lesson, assessment and
                                      examination id ever shipped (written)
  src/features/guide/courses/<course>/index.json   the outline, loaded with
                                      the course list
  src/features/guide/courses/<course>/m01.json ... one module per file
  src/features/guide/courses/<course>/t1.json  ... one examination per file

Every Scripture reference becomes a link the app opens in the Bible, every
WSC/WLC/WCF reference a link it opens in the Confessions. Every quotation
set off as a block quote and ending in a reference is compared, word for
word, with the KJV or the 1647 Standards as the app ships them, and every
difference is listed in reference/courses/<course>/quotations.txt.

The build stops (exit 1) when the template is broken: a lesson part missing
or out of order, an assessment question without four choices or a key, a
reference that is not a real verse, an id shipped before that has gone.

Usage (from the repo root):
    python tools/build-course.py rti
"""

import json
import re
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DB = ROOT / "content" / "content.db"

LESSON_PARTS = [
    ("objectives", "Learning objectives"),
    ("scripture", "Assigned Scripture"),
    ("confession", "Confessional references"),
    ("terms", "Definitions of key terms"),
    ("exposition", "Biblical exposition"),
    ("history", "How the Reformed church has understood it"),
    ("errors", "Common errors and objections"),
    ("application", "Practical application"),
    ("comfort", "Comfort and encouragement for believers"),
    ("memorize", "Catechism question to memorize"),
    ("review", "Review and reflection questions"),
    ("reading", "Further reading"),
]
# Parts a lesson may add after the twelve.
EXTRA_PARTS = {"Sources": "sources"}

errors = []
warnings = []


def err(where, msg):
    errors.append(f"{where}: {msg}")


def warn(where, msg):
    warnings.append(f"{where}: {msg}")


# ---------------------------------------------------------------------------
# The Bible's books, as the app numbers them, and how long each chapter is.

def load_bible():
    c = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
    names = {name: bid for bid, name in c.execute("SELECT id, name FROM books")}
    names["Psalm"] = names["Psalms"]
    # A sentence never begins with a numeral: "First Corinthians 10:31".
    for name, bid in list(names.items()):
        if name[:2] in ("1 ", "2 ", "3 "):
            names[["First", "Second", "Third"][int(name[0]) - 1] + name[1:]] = bid
    kjv = c.execute("SELECT id FROM translations WHERE code='KJV'").fetchone()[0]
    last = {}
    text = {}
    for b, ch, v, t in c.execute("SELECT book_id, chapter, verse, text FROM verses WHERE translation_id=? ORDER BY book_id, chapter, verse", (kjv,)):
        last[(b, ch)] = max(last.get((b, ch), 0), v)
        text[(b, ch, v)] = t
    sections = {}
    for code, sid, heading, prompt, body in c.execute(
        "SELECT d.code, s.id, s.heading, s.prompt, s.body FROM westminster_sections s JOIN westminster_documents d ON d.id=s.document_id WHERE d.code IN ('wsc','wlc','wcf')"
    ):
        sections[sid] = (code, heading, prompt or "", body)
    return names, last, text, sections


NAMES, LAST_VERSE, KJV, SECTIONS = load_bible()
ONE_CHAPTER = {31, 57, 63, 64, 65}  # Obadiah, Philemon, 2 John, 3 John, Jude
BOOK_ALT = "|".join(re.escape(n) for n in sorted(NAMES, key=len, reverse=True))
REF_RE = re.compile(rf"\b(?P<book>{BOOK_ALT}) (?P<ch>\d+)(?::(?P<v>\d+)(?:[-–](?P<to>\d+)(?::(?P<to2>\d+))?)?|[-–](?P<cto>\d+))?(?![\d])")
# Another chapter and verse of the same book: "Romans 1:20, 2:14-15".
CONT_CV = re.compile(r"(?P<sep>,\s*(?:and\s+)?|\s+and\s+)(?P<ch>\d+):(?P<v>\d+)(?:[-–](?P<to>\d+))?(?![\d:])")
# Another verse of the same chapter: "Romans 8:28, 30".
CONT_V = re.compile(r"(?P<sep>,\s*(?:and\s+)?)(?P<v>\d+)(?:[-–](?P<to>\d+))?(?![\d:])(?!\s+[A-Z])")
# Whole chapters after one: "2 Chronicles 19:8-11, 29 and 30", where no
# verse 29 exists, so 29 and 30 are chapters.
CONT_CH = re.compile(r"(?P<sep>,\s*(?:and\s+)?|\s+and\s+)(?P<ch>\d+)(?![\d:])(?!\s+[A-Z])")

STD_RE = re.compile(r"\b(?P<doc>WSC|WLC|WCF) (?P<n>\d+)(?:\.(?P<s>\d+))?(?![\d])")
STD_CONT = re.compile(r"(?P<sep>,\s*(?:and\s+|or\s+)?|\s+and\s+|\s+or\s+|\s+to\s+)(?P<n>\d+)(?:\.(?P<s>\d+))?(?![\d:])(?!\s+[A-Z])")

WSC_FIRST, WLC_FIRST = 369, 173
WCF_COUNTS = [10, 3, 8, 2, 7, 6, 6, 8, 5, 4, 6, 1, 3, 3, 6, 7, 3, 4, 7, 4, 8, 7, 4, 6, 6, 3, 5, 7, 8, 4, 5, 3, 3]


def section_id(doc, n, s=None):
    if doc == "wsc":
        return WSC_FIRST + n - 1 if 1 <= n <= 107 else None
    if doc == "wlc":
        return WLC_FIRST + n - 1 if 1 <= n <= 196 else None
    if not 1 <= n <= 33:
        return None
    s = s or 1
    if not 1 <= s <= WCF_COUNTS[n - 1]:
        return None
    return sum(WCF_COUNTS[: n - 1]) + s


def passage(where, book, ch, v=None, to=None, to_ch=None):
    """[book, chapter, verse?, to?], checked against the KJV."""
    if book in ONE_CHAPTER and v is None and to is None:
        ch, v = 1, ch
    if (book, ch) not in LAST_VERSE:
        err(where, f"no chapter {ch} in book {book}")
        return None
    last = LAST_VERSE[(book, ch)]
    if v is not None and not 1 <= v <= last:
        err(where, f"book {book} {ch}:{v} is past the chapter's {last} verses")
        return None
    if to_ch is not None:
        # Into the next chapter: link to the first chapter's part.
        return [book, ch, v, last] if v != last else [book, ch, v]
    if to is not None:
        if not v < to <= last:
            err(where, f"book {book} {ch}:{v}-{to} is not a range in the chapter")
            return [book, ch, v]
        return [book, ch, v, to]
    return [book, ch] if v is None else [book, ch, v]


# ---------------------------------------------------------------------------
# Inline text: bold, italic, links, then references inside the plain runs.
#
#   "text" | {"b": [...]} | {"i": [...]} | {"a": url, "c": [...]}
#   {"r": [book, chapter, verse?, to?], "c": "John 17:3"}
#   {"s": [doc, n, section?, id], "c": "WCF 1.6"}
#   {"br": 1}

def link_refs(text, where, refs):
    out = []
    pos = 0
    spans = []
    for m in REF_RE.finditer(text):
        if spans and m.start() < spans[-1][1]:
            continue
        book = NAMES[m["book"]]
        v = int(m["v"]) if m["v"] else None
        if m["cto"] and book in ONE_CHAPTER:
            # "Jude 3-4": verses of the one chapter.
            p = passage(where, book, 1, int(m["ch"]), int(m["cto"]))
        elif m["cto"]:
            # "Psalms 120-134": open the first chapter.
            p = passage(where, book, int(m["ch"]))
        else:
            p = passage(where, book, int(m["ch"]), v, int(m["to"]) if m["to"] and not m["to2"] else None, int(m["to"]) if m["to2"] else None)
        end = m.end()
        items = [(m.start(), end, p)]
        ch = int(m["ch"])
        last_v = v
        chapters = False
        while True:
            rest = text[end:]
            if chapters:
                c = CONT_CH.match(rest)
                if c and (book, int(c["ch"])) in LAST_VERSE:
                    ch = int(c["ch"])
                    s = end + c.start("ch")
                    end = end + c.end()
                    items.append((s, end, passage(where, book, ch)))
                    continue
                break
            c = CONT_CV.match(rest)
            if c:
                ch = int(c["ch"])
                last_v = int(c["v"])
                q = passage(where, book, ch, last_v, int(c["to"]) if c["to"] else None)
                s = end + c.start("ch")
                end = end + c.end()
                items.append((s, end, q))
                continue
            c = CONT_V.match(rest) if last_v is not None else None
            if c and not c["to"] and int(c["v"]) > LAST_VERSE.get((book, ch), 999) and (book, int(c["v"])) in LAST_VERSE:
                ch = int(c["v"])
                chapters = True
                s = end + c.start("v")
                end = end + c.end()
                items.append((s, end, passage(where, book, ch)))
                continue
            if c:
                last_v = int(c["v"])
                q = passage(where, book, ch, last_v, int(c["to"]) if c["to"] else None)
                s = end + c.start("v")
                end = end + c.end()
                items.append((s, end, q))
                continue
            break
        for it in items:
            spans.append(it)
    for m in STD_RE.finditer(text):
        if any(a <= m.start() < b for a, b, _ in spans):
            continue
        doc = m["doc"].lower()
        items = []

        def std(s, e, n, sec):
            sid = section_id(doc, n, sec)
            if sid is None:
                err(where, f"no {doc.upper()} {n}{'.' + str(sec) if sec else ''}")
                return
            items.append((s, e, ("s", [doc, n, sec, sid] if sec else [doc, n, None, sid])))

        std(m.start(), m.end(), int(m["n"]), int(m["s"]) if m["s"] else None)
        end = m.end()
        while True:
            c = STD_CONT.match(text[end:])
            if not c:
                break
            std(end + c.start("n"), end + c.end(), int(c["n"]), int(c["s"]) if c["s"] else None)
            end += c.end()
        spans.extend(items)
    spans.sort(key=lambda x: x[0])
    for s, e, p in spans:
        if s > pos:
            out.append(text[pos:s])
        label = text[s:e]
        if p is None:
            out.append(label)
        elif isinstance(p, tuple):
            doc, n, sec, sid = p[1]
            out.append({"s": [doc, n, sec, sid] if sec else [doc, n, None, sid], "c": label})
        else:
            out.append({"r": p, "c": label})
            refs.append(p)
        pos = e
    if pos < len(text):
        out.append(text[pos:])
    return out


INLINE_RE = re.compile(r"\*\*(?P<b>.+?)\*\*|(?<![\w*])\*(?P<i>[^*\n]+?)\*(?![\w*])|\[(?P<at>[^\]]+)\]\((?P<href>[^)\s]+)\)|\\$")


def inline(text, where, refs):
    out = []
    pos = 0
    for m in INLINE_RE.finditer(text):
        if m.start() > pos:
            out.extend(link_refs(text[pos : m.start()], where, refs))
        if m["b"] is not None:
            out.append({"b": inline(m["b"], where, refs)})
        elif m["i"] is not None:
            out.append({"i": inline(m["i"], where, refs)})
        elif m["at"] is not None:
            out.append({"a": m["href"], "c": inline(m["at"], where, refs)})
        else:
            out.append({"br": 1})
        pos = m.end()
    if pos < len(text):
        out.extend(link_refs(text[pos:], where, refs))
    return [x for x in out if x != ""]


def plain(runs):
    """The text of inline runs, without markup."""
    s = ""
    for r in runs:
        if isinstance(r, str):
            s += r
        elif "br" in r:
            s += "\n"
        elif "r" in r or "s" in r:
            s += r["c"]
        else:
            s += plain(r.get("b") or r.get("i") or r.get("c") or [])
    return s


# ---------------------------------------------------------------------------
# Blocks: the Markdown a lesson uses, and nothing more.
#
#   {"t": "p", "c": runs}           a paragraph ("turn": "turn-1" for Your turn)
#   {"t": "h", "c": runs}           a ##### heading
#   {"t": "q", "c": [runs, ...]}    a block quote, paragraph by paragraph
#   {"t": "ol"|"ul", "items": [{"c": runs, "sub": block?}]}
#   {"t": "table", "head": [runs], "rows": [[runs]]}

LIST_RE = re.compile(r"^(?P<ind> *)(?P<mark>\d+\.|[-*])\s+(?P<text>.*)$")


def blocks(lines, where, refs):
    out = []
    i = 0
    n = len(lines)
    while i < n:
        ln = lines[i][1]
        w = f"{where} (line {lines[i][0]})"
        if not ln.strip():
            i += 1
            continue
        if ln.startswith("##### "):
            out.append({"t": "h", "c": inline(ln[6:].strip(), w, refs)})
            i += 1
        elif ln.startswith(">"):
            paras, cur = [], []
            while i < n and lines[i][1].startswith(">"):
                t = lines[i][1][1:].strip()
                if not t:
                    if cur:
                        paras.append(cur)
                        cur = []
                else:
                    cur.append(t)
                i += 1
            if cur:
                paras.append(cur)
            out.append({"t": "q", "c": [join_lines(p, w, refs) for p in paras]})
        elif ln.startswith("|"):
            rows = []
            while i < n and lines[i][1].startswith("|"):
                cells = [c.strip() for c in lines[i][1].strip().strip("|").split("|")]
                if not all(re.fullmatch(r":?-+:?", c) for c in cells):
                    rows.append([inline(c, w, refs) for c in cells])
                i += 1
            out.append({"t": "table", "head": rows[0], "rows": rows[1:]})
        elif LIST_RE.match(ln):
            m = LIST_RE.match(ln)
            base = len(m["ind"])
            kind = "ol" if m["mark"][0].isdigit() else "ul"
            items = []
            while i < n:
                m = LIST_RE.match(lines[i][1])
                if not m or len(m["ind"]) != base:
                    break
                text = [m["text"]]
                i += 1
                sub = []
                while i < n and lines[i][1].strip() and not (LIST_RE.match(lines[i][1]) and len(LIST_RE.match(lines[i][1])["ind"]) == base):
                    if LIST_RE.match(lines[i][1]) and len(LIST_RE.match(lines[i][1])["ind"]) > base:
                        sub.append(lines[i])
                    elif sub:
                        sub.append(lines[i])
                    else:
                        text.append(lines[i][1].strip())
                    i += 1
                item = {"c": join_lines(text, w, refs)}
                if sub:
                    dedent = min(len(l) - len(l.lstrip(" ")) for _, l in sub)
                    item["sub"] = blocks([(k, l[dedent:]) for k, l in sub], where, refs)
                items.append(item)
                # A blank line between items of one list.
                j = i
                while j < n and not lines[j][1].strip():
                    j += 1
                if j < n and LIST_RE.match(lines[j][1]) and len(LIST_RE.match(lines[j][1])["ind"]) == base and (LIST_RE.match(lines[j][1])["mark"][0].isdigit()) == (kind == "ol"):
                    i = j
            out.append({"t": kind, "items": items})
        elif ln.startswith("#"):
            err(w, f"unexpected heading here: {ln.strip()}")
            i += 1
        else:
            para = []
            while i < n and lines[i][1].strip() and not re.match(r"^(#|>|\|)", lines[i][1]) and not LIST_RE.match(lines[i][1]):
                para.append(lines[i][1].strip())
                i += 1
            b = {"t": "p", "c": join_lines(para, w, refs)}
            out.append(b)
    return out


def join_lines(parts, where, refs):
    """Lines of one paragraph: a trailing backslash is a line break."""
    runs = []
    for k, p in enumerate(parts):
        hard = p.endswith("\\")
        runs.extend(inline(p[:-1] if hard else p, where, refs))
        if k < len(parts) - 1:
            runs.append({"br": 1} if hard else " ")
    # Merge adjacent strings.
    merged = []
    for r in runs:
        if isinstance(r, str) and merged and isinstance(merged[-1], str):
            merged[-1] += r
        else:
            merged.append(r)
    return merged


# ---------------------------------------------------------------------------
# The heading tree.

def sections(lines, level):
    """Split (lineno, text) lines at headings of exactly `level` #s:
    (heading text, lineno, body lines) after a preamble."""
    mark = "#" * level + " "
    pre, out = [], []
    for ln in lines:
        if ln[1].startswith(mark):
            out.append([ln[1][len(mark) :].strip(), ln[0], []])
        elif out:
            out[-1][2].append(ln)
        else:
            pre.append(ln)
    return pre, out


def first_para(bl):
    for b in bl:
        if b["t"] == "p":
            return b
    return None


def parse_lesson(mod, title_line, lineno, body):
    m = re.match(r"Lesson (\d+)\. (.+)$", title_line)
    lid = f"{mod['id']}.l{m[1]}"
    where = f"Module {mod['n']} Lesson {m[1]}"
    refs = []
    pre, parts = sections(body, 4)
    lesson = {"id": lid, "n": int(m[1]), "title": m[2].strip(), "lead": blocks(pre, where, refs), "parts": []}
    names = [p[0] for p in parts]
    expected = [t for _, t in LESSON_PARTS]
    core = [x for x in names if x not in EXTRA_PARTS]
    if core != expected:
        err(f"{where} (line {lineno})", f"parts are {core}, expected the twelve in order")
    keys = dict((t, k) for k, t in LESSON_PARTS)
    turns = 0
    for head, ln, pbody in parts:
        key = keys.get(head) or EXTRA_PARTS.get(head)
        if not key:
            err(f"{where} (line {ln})", f"unknown part {head!r}")
            continue
        part_refs = refs if key != "scripture" else []
        bl = blocks(pbody, f"{where}, {head}", part_refs)
        if key == "exposition":
            for b in bl:
                if b["t"] == "p" and b["c"] and isinstance(b["c"][0], dict) and "b" in b["c"][0] and plain(b["c"][0]["b"]).startswith("Your turn"):
                    turns += 1
                    b["turn"] = f"turn-{turns}"
        lesson["parts"].append({"key": key, "title": head, "blocks": bl})
        if key == "scripture":
            lesson["passages"] = part_refs
            refs.extend(part_refs)
            if not part_refs:
                err(f"{where} (line {ln})", "no passages in Assigned Scripture")
        elif key == "memorize":
            text = "\n".join(l for _, l in pbody)
            q = re.search(r"Q\. (\d+)\.", text)
            if not q:
                err(f"{where} (line {ln})", "no catechism question to memorize")
            else:
                doc = "wlc" if "Larger Catechism" in text else "wsc"
                lesson["memorize"] = [doc, int(q[1])]
        elif key == "review":
            lists = [b for b in bl if b["t"] == "ol"]
            if len(lists) != 1:
                err(f"{where} (line {ln})", "review questions should be one numbered list")
            else:
                lesson["reviewCount"] = len(lists[0]["items"])
        elif key == "reading":
            items = []
            for b in bl:
                if b["t"] == "ul":
                    for it in b["items"]:
                        titles = [plain(r["i"]) for r in it["c"] if isinstance(r, dict) and "i" in r]
                        text = plain(it["c"])
                        level = re.search(r"\((introductory|advanced)\)\s*$", text)
                        items.append({"author": text.split(",")[0].strip(), "title": titles[0] if titles else None, "level": level[1] if level else None})
            lesson["reading"] = items
    lesson["turns"] = turns
    # The passages a lesson expounds: its block quotes of Scripture.
    exp = next((p for p in lesson["parts"] if p["key"] == "exposition"), None)
    taught = []
    for b in exp["blocks"] if exp else []:
        if b["t"] == "q":
            for r in b["c"][-1][::-1]:
                if isinstance(r, dict) and "r" in r:
                    taught.append(r["r"])
                    break
    lesson["taught"] = taught
    return lesson


def letter(s):
    return "ABCD".index(s.strip()[0])


def parse_assessment(aid, kind, title, where, body):
    refs = []
    pre, parts = sections(body, 4)
    a = {"id": aid, "kind": kind, "title": title, "intro": blocks(pre, where, refs)}
    intro_text = "\n".join(l for _, l in pre)
    # "at least 8 of 10 in Part A", "8 of 10 questions in Part A and 4 of 5 in Part B".
    pa = re.search(r"at least (\d+) of (\d+)(?: questions)? in Part A", intro_text)
    pb = re.search(r"(\d+) of (?:the )?(\d+)(?: questions)? in Part B", intro_text)
    if not pa or not pb:
        err(where, "the pass marks (Part A and Part B) are not stated as expected")
    a["pass"] = {"a": [int(pa[1]), int(pa[2])] if pa else [8, 10], "b": [int(pb[1]), int(pb[2])] if pb else None}
    by = {}
    for head, ln, pbody in parts:
        if head == "Grading guide":
            # One guide for both parts, each begun by "**Part B.**" / "**Part C.**".
            cur = None
            split = {}
            for w, l in pbody:
                g = re.match(r"\*\*Part ([BC])\.\*\*\s*(.*)$", l)
                if g:
                    cur = f"Grading guide for Part {g[1]}"
                    split[cur] = [(w, g[2])] if g[2].strip() else []
                elif cur:
                    split[cur].append((w, l))
            for key, sbody in split.items():
                by[key] = (key, ln, sbody, None)
            if not split:
                err(where, "the Grading guide has no **Part B.** or **Part C.**")
            continue
        m = re.match(r"(Part [ABC])\. (.+)$|(Answer key for Part A)|(Grading guide for Part B)|(Grading guide for Part C)", head)
        if not m:
            a.setdefault("extra", []).append({"title": head, "blocks": blocks(pbody, f"{where}, {head}", refs)})
            continue
        key = m[1] or m[3] or m[4] or m[5]
        by[key] = (head, ln, pbody, m[2])
    for need in ("Part A", "Part B", "Part C", "Answer key for Part A", "Grading guide for Part B"):
        if need not in by:
            err(where, f"no {need}")
    if errors and any(e.startswith(where) for e in errors[-3:]):
        return a

    # Part A: the questions, their choices, and the key.
    head, ln, pbody, sub = by["Part A"]
    bl = blocks(pbody, f"{where}, Part A", refs)
    qs = [b for b in bl if b["t"] == "ol"]
    questions = []
    for q in (qs[0]["items"] if qs else []):
        choices = [it["c"] for it in (q.get("sub") or [{}])[0].get("items", [])] if q.get("sub") else []
        clean = []
        for c in choices:
            c = list(c)
            if isinstance(c[0], str):
                c[0] = re.sub(r"^[A-D]\.\s*", "", c[0])
            clean.append(c)
        questions.append({"q": q["c"], "choices": clean})
    key_bl = blocks(by["Answer key for Part A"][2], f"{where}, answer key", refs)
    table = next((b for b in key_bl if b["t"] == "table"), None)
    if not table:
        err(where, "the answer key has no table")
    else:
        for row in table["rows"]:
            k = int(plain(row[0])) - 1
            if not 0 <= k < len(questions):
                err(where, f"answer key row {k + 1} has no question")
                continue
            questions[k]["answer"] = letter(plain(row[1]))
            questions[k]["from"] = f"{plain(table['head'][2])} {plain(row[2])}"
            questions[k]["why"] = row[3]
    for k, q in enumerate(questions):
        if len(q["choices"]) != 4:
            err(where, f"Part A question {k + 1} has {len(q['choices'])} choices")
        if "answer" not in q:
            err(where, f"Part A question {k + 1} has no key")
    if len(questions) != a["pass"]["a"][1]:
        err(where, f"Part A has {len(questions)} questions, the pass mark counts {a['pass']['a'][1]}")
    a["a"] = {"title": head, "intro": [b for b in bl if b is not (qs[0] if qs else None)], "questions": questions}

    # Part B: the questions and the grading guide's points for each.
    head, ln, pbody, sub = by["Part B"]
    bl = blocks(pbody, f"{where}, Part B", refs)
    ols = [b for b in bl if b["t"] == "ol"]
    bq = ols[-1]["items"] if ols else []
    g_bl = blocks(by["Grading guide for Part B"][2], f"{where}, grading guide B", refs)
    g_ols = [b for b in g_bl if b["t"] == "ol"]
    guide = g_ols[0]["items"] if g_ols else []
    if len(guide) != len(bq):
        err(where, f"Part B has {len(bq)} questions and its grading guide {len(guide)}")
    if a["pass"]["b"] and a["pass"]["b"][1] != len(bq):
        err(where, f"Part B has {len(bq)} questions, the pass mark counts {a['pass']['b'][1]}")
    a["b"] = {
        "title": head,
        "intro": [b for b in bl if b is not (ols[-1] if ols else None)],
        "questions": [{"q": q["c"], "guide": guide[k]["c"] if k < len(guide) else []} for k, q in enumerate(bq)],
        "guideIntro": [b for b in g_bl if b["t"] != "ol"],
    }

    # Part C: the prompt(s), and the rubric (in Part C or its own guide).
    head, ln, pbody, sub = by["Part C"]
    bl = blocks(pbody, f"{where}, Part C", refs)
    rubric_from = bl
    guide_intro = []
    if "Grading guide for Part C" in by:
        g = blocks(by["Grading guide for Part C"][2], f"{where}, grading guide C", refs)
        rubric_from = g + bl
        guide_intro = [b for b in g if b["t"] != "table"]
    table = next((b for b in rubric_from if b["t"] == "table"), None)
    if not table:
        err(where, "Part C has no rubric")
    a["c"] = {
        "title": head,
        "intro": [b for b in bl if b is not table],
        "rubric": [{"name": plain(r[0]), "text": r[1]} for r in (table["rows"] if table else [])],
        "rubricHead": plain(table["head"][1]) if table else "",
        "guideIntro": guide_intro,
    }
    return a


def build(course):
    src = ROOT / "reference" / "courses" / course
    out_dir = ROOT / "src" / "features" / "guide" / "courses" / course
    files = sorted(p for p in src.glob("*.md"))
    if not files:
        sys.exit(f"no Markdown in {src}")
    lines = []
    for f in files:
        lines.extend((f"{f.name}:{k + 1}", l.rstrip("\n")) for k, l in enumerate(f.read_text(encoding="utf-8").splitlines()))

    pre, tracks = sections(lines, 1)
    title = None
    about = []
    if tracks and not tracks[0][0].startswith("Track "):
        head = tracks.pop(0)
        title = head[0]
        _, subs = sections(head[2], 2)
        for h, ln, body in subs:
            if h == "Contents":
                continue
            # "### How to use the course" inside becomes a heading block.
            sub_pre, sub3 = sections(body, 3)
            bl = blocks(sub_pre, h, [])
            for h3, _, b3 in sub3:
                bl.append({"t": "h", "c": [h3]})
                bl.extend(blocks(b3, h3, []))
            about.append({"title": h, "blocks": bl})
    if not title:
        err("course", "the first heading should be the course's title")

    index = {"id": course, "title": title, "about": about, "tracks": []}
    ids = []
    taught = []
    quote_jobs = []
    for thead, tln, tbody in tracks:
        m = re.match(r"Track (\d+)\. (.+)$", thead)
        if not m:
            err(tln, f"expected 'Track N. Title', got {thead!r}")
            continue
        tn = int(m[1])
        track = {"n": tn, "title": m[2].strip(), "modules": [], "exam": None}
        tpre, mods = sections(tbody, 2)
        # What a track says before its first module: a lead, then "###"
        # sections ("Before you begin this track") whose "####" heads become
        # headings inside them.
        lead_lines, tsubs = sections(tpre, 3)
        lead = blocks(lead_lines, f"Track {tn}", [])
        if lead:
            track["lead"] = lead
        tparts = []
        for h3, _, b3 in tsubs:
            p4, s4 = sections(b3, 4)
            bl = blocks(p4, f"Track {tn}, {h3}", [])
            for h4, _, b4 in s4:
                bl.append({"t": "h", "c": [h4]})
                bl.extend(blocks(b4, f"Track {tn}, {h4}", []))
            tparts.append({"title": h3, "blocks": bl})
        if tparts:
            track["parts"] = tparts
            quote_jobs.append((f"Track {tn}, before the first module", tparts))
        for mhead, mln, mbody in mods:
            mm = re.match(r"Module (\d+)\. (.+)$", mhead)
            xm = re.match(r"Track (\d+) Examination$", mhead)
            if xm:
                xid = f"{course}.t{tn}.x"
                exam = parse_assessment(xid, "exam", mhead, f"Track {tn} Examination", mbody)
                exam["track"] = tn
                write_json(out_dir / f"t{tn}.json", exam)
                track["exam"] = {"id": xid, "title": mhead, "chunk": f"t{tn}"}
                ids.append(xid)
                quote_jobs.append((mhead, exam))
                continue
            if not mm:
                err(mln, f"expected 'Module N. Title', got {mhead!r}")
                continue
            mn = int(mm[1])
            mod = {"id": f"{course}.m{mn:02d}", "n": mn, "title": mm[2].strip(), "track": tn}
            mpre, subs = sections(mbody, 3)
            lessons = []
            assessment = None
            for shead, sln, sbody in subs:
                if shead == "About this module":
                    mod["about"] = blocks(sbody, f"Module {mn} About", [])
                elif shead.startswith("Lesson "):
                    lessons.append(parse_lesson(mod, shead, sln, sbody))
                elif re.match(rf"Module {mn} Assessment$", shead):
                    assessment = parse_assessment(f"{mod['id']}.a", "assessment", shead, f"Module {mn} Assessment", sbody)
                else:
                    err(sln, f"unexpected section in Module {mn}: {shead!r}")
            if [l["n"] for l in lessons] != list(range(1, len(lessons) + 1)) or not lessons:
                err(mln, f"Module {mn}'s lessons are numbered {[l['n'] for l in lessons]}")
            if not assessment:
                err(mln, f"Module {mn} has no assessment")
            mod["lessons"] = lessons
            mod["assessment"] = assessment
            write_json(out_dir / f"m{mn:02d}.json", mod)
            summary = first_para(mod.get("about", []))
            track["modules"].append(
                {
                    "id": mod["id"],
                    "n": mn,
                    "title": mod["title"],
                    "chunk": f"m{mn:02d}",
                    "summary": summary["c"] if summary else [],
                    "lessons": [{"id": l["id"], "n": l["n"], "title": l["title"], "reviewCount": l.get("reviewCount", 0), "turns": l["turns"]} for l in lessons],
                    "assessment": {"id": assessment["id"], "title": assessment["title"]} if assessment else None,
                }
            )
            ids.extend(l["id"] for l in lessons)
            if assessment:
                ids.append(assessment["id"])
            for l in lessons:
                for p in l["taught"]:
                    taught.append([*p[:2], p[2] if len(p) > 2 else 0, p[3] if len(p) > 3 else (p[2] if len(p) > 2 else 0), l["id"]])
                quote_jobs.append((f"Module {mn} Lesson {l['n']}", l))
            if assessment:
                quote_jobs.append((f"Module {mn} Assessment", assessment))
        index["tracks"].append(track)
    index["taught"] = taught

    # Ids once shipped never go.
    pinned_path = src / "ids.json"
    pinned = json.loads(pinned_path.read_text(encoding="utf-8")) if pinned_path.exists() else []
    gone = [i for i in pinned if i not in ids]
    for i in gone:
        err("ids", f"{i} was shipped and is gone; students' progress is kept by it")

    report = check_quotations(quote_jobs)
    (src / "quotations.txt").write_text(report, encoding="utf-8")

    write_json(out_dir / "index.json", index)
    if not errors:
        pinned_path.write_text(json.dumps(pinned + [i for i in ids if i not in pinned], indent=1) + "\n", encoding="utf-8")
    nmods = sum(len(t["modules"]) for t in index["tracks"])
    nles = sum(len(m["lessons"]) for t in index["tracks"] for m in t["modules"])
    print(f"{title}: {len(index['tracks'])} tracks, {nmods} modules, {nles} lessons, {sum(1 for t in index['tracks'] if t['exam'])} examinations")
    for w in warnings:
        print("warning:", w)
    for e in errors:
        print("error:", e)
    if errors:
        sys.exit(1)


def write_json(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


# ---------------------------------------------------------------------------
# Quotations

def norm(s):
    s = s.replace("’", "'").replace("‘", "'").lower()
    s = re.sub(r"[^a-z0-9' ]+", " ", s)
    s = s.replace("'", "")
    return re.sub(r"\s+", " ", s).strip()


def passage_text(p):
    b, ch = p[0], p[1]
    v = p[2] if len(p) > 2 else 1
    to = p[3] if len(p) > 3 else (p[2] if len(p) > 2 else LAST_VERSE[(b, ch)])
    return " ".join(KJV.get((b, ch, k), "") for k in range(v, to + 1))


def section_text(sid):
    code, heading, prompt, body = SECTIONS[sid]
    return f"{prompt} {body}"


def walk_quotes(obj, found):
    if isinstance(obj, dict):
        if obj.get("t") == "q":
            found.append(obj["c"])
        for v in obj.values():
            walk_quotes(v, found)
    elif isinstance(obj, list):
        for v in obj:
            walk_quotes(v, found)


def diff_words(quote, source):
    """The quotation's words that differ from the closest place in the source,
    as (quote words, source words) pairs."""
    import difflib

    qw, sw = quote.split(), source.split()
    sm = difflib.SequenceMatcher(None, qw, sw, autojunk=False)
    m = max(sm.get_matching_blocks(), key=lambda b: b.size)
    # Align the source to the quotation around its longest common run.
    start = max(0, m.b - m.a - 5)
    sw2 = sw[start : start + len(qw) + 10]
    sm = difflib.SequenceMatcher(None, qw, sw2, autojunk=False)
    out = []
    for op, a1, a2, b1, b2 in sm.get_opcodes():
        if op != "equal":
            out.append((" ".join(qw[a1:a2]), " ".join(sw2[b1:b2])))
    # Trim source overhang at either end (the quotation may start or stop mid-verse).
    if out and not out[0][0]:
        out = out[1:]
    if out and not out[-1][0]:
        out = out[:-1]
    return out


def check_quotations(jobs):
    lines = [
        "Quotations compared with the KJV and the 1647 Standards as the app ships them.",
        "Each entry: where, the reference, and the words that differ (the course's words -> the source's).",
        "",
    ]
    checked = differ = 0
    for where, obj in jobs:
        quotes = []
        walk_quotes(obj, quotes)
        for paras in quotes:
            last = paras[-1]
            # The citation: the last link in the quote's last paragraph, in parentheses at its end.
            tail = plain(last).rstrip()
            if not tail.endswith(")"):
                continue
            cites = []
            k = len(last) - 1
            while k >= 0 and not (isinstance(last[k], str) and "(" in last[k]):
                if isinstance(last[k], dict) and ("r" in last[k] or "s" in last[k]):
                    cites.insert(0, last[k])
                k -= 1
            if not cites:
                continue
            text = " ".join(plain(p) for p in paras)
            text = text[: text.rfind("(")]
            text = re.sub(r"\bQ\. \d+\.\s*", "", text)
            text = re.sub(r"(^|\s)A\.\s", " ", text)
            if "r" in cites[0]:
                source = " ".join(passage_text(c["r"]) for c in cites if "r" in c)
            else:
                source = " ".join(section_text(c["s"][3]) for c in cites if "s" in c)
            label = plain([c for c in cites])
            checked += 1
            bad = []
            for part in re.split(r"\.\s*\.\s*\.|…", text):
                n = norm(part)
                if len(n.split()) < 3:
                    continue
                if n not in norm(source):
                    bad.extend(diff_words(n, norm(source)))
            if bad:
                differ += 1
                lines.append(f"{where}  ({' '.join(c['c'] for c in cites)})")
                for a_, b_ in bad[:12]:
                    lines.append(f"    {a_ or '(nothing)'}  ->  {b_ or '(nothing)'}")
                lines.append("")
    lines.insert(2, f"{checked} block quotations with a reference checked; {differ} differ.")
    print(f"quotations: {checked} checked, {differ} differ (see quotations.txt)")
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else "rti")

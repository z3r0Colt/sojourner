# Courses in Guided study: Reformed Doctrine

Planned and built 2026-12-13 (uncommitted). See Progress at the end. Source file:
`C:\Users\coltm\Downloads\Reformed Theological Institute Modules 1-21 (2).md`
(read, not changed).

## What arrived

Three finished tracks of Colt's course, written to the template in the
`reformed-institute-module` skill. The template holds everywhere, which is
why the plan below can read the Markdown as it is.

| | Count |
|---|---|
| Tracks | 3 (Foundations; First Steps in the Christian Life; Scripture and Interpretation) |
| Modules | 21 (6, 6, 9) |
| Lessons | 84, every one with the same 12 parts in the same order |
| Module assessments | 21 (Part A multiple choice with answer key, Part B short answer with grading guide, Part C essay with rubric) |
| Track examinations | 3 (same shape; their Part B and C titles vary: "Interpreting a passage", "Pastoral case", "Exposition", "Essay") |
| "Your turn" exercises | 24 (from Module 7 on, inside Reasoning from Scripture) |
| Words | about 317,000 (1.8 MB) |
| Scripture references | about 2,100 |
| Standards references (WSC, WLC, WCF) | about 1,600 |
| Quotation lines (`>`) | 733 |
| Odd parts | three lessons in Module 4 end with a `Sources` list that has web links |

Each lesson: Learning objectives, Assigned Scripture, Confessional references,
Definitions of key terms, Biblical exposition (ending in Reasoning from
Scripture), How the Reformed church has understood it, Common errors and
objections, Practical application, Comfort and encouragement, Catechism
question to memorize (a Shorter Catechism question in every lesson so far),
Review and reflection questions, Further reading.

## Where it goes in the app

**Guided study**, as its second course. The page was built for this: it
lists courses, and today shows one course plus a card saying "Other courses
are being written. They will be listed here." The house rules already name
the courses **Guided study**.

The two courses differ in shape, and the plan keeps both shapes:

| | Shorter Catechism course (built) | Institute (new) |
|---|---|---|
| A lesson is | a list of steps that open panes and tick themselves off | a written lesson of 2,300 to 3,000 words, read, then worked |
| Written as | TypeScript data in `src/features/guide/lessons/` | Markdown in the skill's template |
| Grouped in | units | tracks, then modules |
| Tested by | the quiz in each lesson | module assessments and track examinations |

So `Course` gains a `kind` ("steps" or "reading"), and each kind has its own
lesson view inside the same Guide pane. Everything around the lesson is
shared: the course list, progress, Continue on Today, the notebook, leader
mode, opening panes beside the Guide (`openStep.ts`).

The course's own words are kept on screen: Track, Module, Lesson,
Assessment, Examination.

## Rules carried over from the first course

- Progress moves when the student finishes something, never by the
  calendar. The course's "one lesson a week" is shown as a suggested pace.
  No streaks and no "behind".
- Checks mark things done and never block. The course says to take a track
  examination after passing its module assessments. The app says so and
  shows which are passed, but leaves every lesson and exam open.
- What the student makes stays ordinary app content: memory cards, notes,
  prayers. Written answers live in Guided study's progress, which travels
  with backups.
- Reachable from a verse (house rules, "the one idea"): a passage the course
  expounds offers the lesson that expounds it.
- No network. The `Sources` web links show as links the student chooses to
  open in a browser. Nothing is fetched.

## Authoring: the Markdown is the source

Colt keeps writing modules the way he does now. Adding one to the app is:
save the module as Markdown into the repo, run one tool, commit.

```text
reference/courses/rti/
  course.md          the title, About this course, and How to use it (the file's opening)
  LICENSE            the course text's own terms (decision 1)
  ids.json           pinned ids, written by the tool (below)
  t1-exam.md         Track 1 Examination
  m01.md ... m21.md  one file per module, as the skill makes them (one doc per module)
tools/build-course.py
  reads the folder, checks it, writes:
src/features/guide/courses/rti/
  index.json         tracks, modules, lesson titles and ids (small, loaded with the course list)
  m01.json ...       one module per file, loaded only when opened
```

One file per module matches how the skill writes them (one Claude Doc per
module), keeps a change to Module 9 out of every other module's diff, and
lets the app load one module at a time (about 90 KB each). A first run
splits the current single file into these pieces.

### Why bundled JSON, not content.db

- The first course is already bundled data, and its lessons load with the
  app. The institute is far bigger, so it loads per module, which Vite does
  for free with `import()`.
- It works the same on the desktop and the web with no backend command, no
  content migration, and no new upload of the 900 MB web content.
- The cost: course text is not in the app's search. That can be added later
  as a content.db table filled from the same JSON, without changing the
  authoring.

Later, if courses should be released on their own schedule, or by other
teachers, the same JSON can travel in a pack (`.sjpack` of kind "course").
That is a separate decision (decision 6) and nothing here blocks it.

### What the tool reads

- The heading tree: `# Track N.`, `## Module N.`, `### Lesson N.`,
  `### Module N Assessment`, `## Track N Examination`, and the twelve `####`
  parts in order.
- Inline: bold, italic, block quotes (with the reference in the closing
  parentheses), numbered and bulleted lists, tables, links.
- Scripture references, turned into links the app can open: "John 17:3",
  "2 Timothy 3:14-17", "Romans 1:20, 2:14-15", "verses 23-28" after a named
  chapter. The book names follow the app's own list (`B` in
  `lessons/steps.ts`).
- Standards references: "WSC 86", "WCF 1.6", "WLC 1", "WSC 1 to 3", "Q. 2".
  Section ids are computed with `sectionId()` in `course.ts`, as the first
  course does.
- Assigned Scripture as a list of passages; the catechism question's
  number; the eight review questions; Further reading as author, title,
  chapters, and level (introductory or advanced).
- Assessments: Part A questions with their four choices, joined to the
  answer key's row (answer letter, lesson, why the best distractor is
  wrong); Part B questions joined to the grading guide's points; Part C
  prompts and the rubric's five standards; the pass marks as written.
- "Your turn" paragraphs as exercises with a box to write in.

### What the tool refuses

The build stops, naming file and line, when: a lesson part is missing or out
of order; a Part A question has other than four choices or no key row; a key
row names a lesson that does not exist; a reference cannot be parsed; an id
pinned in `ids.json` has disappeared.

### Stable ids

Progress is kept by id, so ids never change once shipped: `rti.m01.l1`,
`rti.m01.a` (assessment), `rti.t1.x` (examination). They come from the
outline's numbers, which are settled. The tool writes every id it has
shipped to `ids.json`; if a later edit would drop one (a module renumbered,
a lesson merged), it stops and asks for a mapping, the way the Standards'
section ids are pinned for user.db.

### The quotation check (the first thing to build)

The skill asks the reviewing elder to check every quotation from Scripture
and the Standards. The app has both texts: the KJV, and the Standards as
Westminster wrote them in 1647 (confirmed: its WCF 23.3 has "call synods"
and "heresies be suppressed", so it is the original, not the American
revision). The tool compares every quotation with them, word for word, and
writes a report: each quotation that differs, with both wordings side by
side. Ellipses and the course's own trimming are allowed for. The first
course's `tools/check-guide-lessons.py` does this already and caught about
twelve misquotes; this extends it.

This needs no change to the app and is useful whatever else is decided, so
it is phase 1. Its report goes to Colt and the elder.

## What the student sees

### The course page

Guided study lists both courses. Opening the institute shows: About this
course and How to use it (folded after the first visit), then the tracks,
each with its modules, each module's four lessons and its assessment, with
what is done and what is passed. A Continue card at the top, as now.

### A lesson

The Guide pane, with the Bible beside it on the first assigned passage
(the existing `layOutLesson`).

At the top, the lesson's opening paragraph and objectives, then **This
week**, a short list that ticks itself off and never blocks:

- Read the assigned Scripture: each passage is a button that turns the Bible
  pane to it; ticked when all have been opened.
- Read the lesson: ticked on reaching its end, or by hand.
- Learn the catechism question: Add to memory (the existing catechism
  memory); ticked when the card exists.
- Answer the review questions: eight boxes at the end; ticked when they are
  answered.

Then the lesson in full, set like a book in the reading font. Every
Scripture reference opens the Bible pane beside the lesson; every Standards
reference opens the Confessions pane on that question or paragraph, where
the commentaries are a click away. A quotation of the Standards can be
followed to its proof texts. Further reading names a library book as a link
when the student has it installed (Calvin, Watson, Owen, Henry, Edwards,
Perkins, Sibbes, Bunyan and others are on the shelves); modern titles are
plain text.

The steps that make the first course lively come in where the lesson asks
for them, without rewriting it: a "Your turn" exercise has a box to write in
before the reasoning that follows it; the Practical application can be
written as a note on a verse; the closing prayer of the first course has no
counterpart and is not invented.

### An assessment or examination

- **Part A**: the ten questions, answered then submitted together. The
  score shows, each question shows the right answer, and the key's "why the
  best distractor is wrong" shows under any question missed. It can be taken
  again.
- **Parts B and C**: a box per question; once written, the grading guide's
  points appear as a checklist ("My answer names at least two of..."), and
  the student marks each answer satisfactory or not. Part C shows the
  five-standard rubric.
- **Passed** when Part A is 8 of 10 or better and B and C meet the marks as
  written (the examinations' marks differ, and are read from the text).
- **Read with an elder**: the course asks for this, so the assessment has a
  tick with an optional name and date, and prints (below).

Self-study means the answer key ships with the app. A student could look; the
course already trusts him to grade his own Part B and C.

### Printing

On the desktop, as for the first course:

- **My notebook** gains the institute: per lesson, the review answers and
  exercises; per assessment, the answers and marks. This is the page a
  student takes to his elder.
- **Leader's copy** (leader mode, already a setting): a lesson's review
  questions for a class, and an assessment with its key, grading guides and
  rubric.

### Elsewhere

- **Today**: "Continue: Module 3, Lesson 2. ...", as for the first course,
  once begun.
- **From a verse**: the passages each lesson quotes in its Biblical
  exposition are indexed by the tool, and the study panes that follow the
  Bible show "Taught in Guided study: Module 1, Lesson 1" for them.
- **Purposes**: no change to what a newcomer sees. Guided study is where it
  is now.

## Progress

Kept in the existing setting `guided_study`, so it travels with backups:

- `lessons` keyed by id as now (`rti.m01.l1`), with `done`, `answers`
  (review questions and exercises).
- New `assessments` keyed by id: Part A picks and score, Part B and C texts
  and the student's marks, the elder tick, passed-at.
- `current` becomes per course, so Continue in one course doesn't jump to
  the other.

A full course of written answers is a few hundred KB of JSON in one setting.
If that proves slow, answers move to a user.db table later; the shape above
does not change.

## Code changes, in outline

- `course.ts`: `Course` gains `kind`, its own units or tracks, and
  per-course `nextLesson` and progress (today `UNITS`, `LESSONS` and
  `COURSES[0]` are used directly in places).
- `GuideView.tsx`: the course list chooses a course; a `ReadingLessonView`
  and an `AssessmentView` beside the existing `LessonView`.
- A small renderer for the tool's block format (no Markdown library at run
  time; the tool turns Markdown into typed blocks and inline runs, with
  references already resolved).
- `openStep.ts`: reused for opening the Bible and the Confessions.
- `GuidePrint.tsx`: the institute's notebook and leader pages.
- `GuideToday.tsx`: the current course's Continue.
- Study panes: the "Taught in Guided study" line from the tool's passage
  index.
- Help: the written tutorial's Guided study part, README counts, house rules
  (Track, Module, Assessment, Examination), changelog.

## Adding more later

- **A new module or track of this course**: save the Markdown in
  `reference/courses/rti/`, run `python tools/build-course.py rti`, read the
  quotation report, commit. Nothing in the app changes.
- **A correction to a lesson**: edit its Markdown and rebuild. Progress is
  kept by id, so students lose nothing.
- **A new course**: a new folder with its `course.md`, and one line in the
  course list. A course in the same template needs no code.
- **A different template** (a course that isn't four lessons and an
  assessment): the tool reads the template from the headings, so a new
  shape is a change to the tool, not to the app, as long as it is made of
  the same pieces (text, references, questions, assessments).

## Phases

| Phase | Work | Done when |
|---|---|---|
| 0 | Colt's decisions below | answered |
| 1 | `tools/build-course.py`: split the file, parse, validate, pin ids, quotation report. No app change | every module builds; report in Colt's hands |
| 2 | Course model made per-course; the first course unchanged | existing guide tests pass, plus new ones |
| 3 | Course page and reading lesson: references, This week, memory, review answers, exercises | a lesson of each track read through in the app |
| 4 | Assessments and examinations | each part graded as the text says; Part A keys match |
| 5 | Today, notebook and leader printing | printed notebook checked as an image |
| 6 | From a verse; Help, README, house rules, changelog | the tutorial names every control as labelled |
| 7 | Web check at phone and desktop widths, then a release | `web-survey.mjs` clean; one module opened offline |

Phases 2 to 6 are one release's work; phase 1 can go to Colt and the elder
straight away.

## Testing

- The tool: unit tests on a small sample module, plus the full course must
  build with zero errors.
- TypeScript: every module JSON loads, every reference resolves to a real
  verse or section, every Part A key points at a choice, every id in
  `ids.json` is present (like `course.test.ts` for the first course).
- The app, driven through the debugging port in an isolated profile
  (`reference_drive_tauri_app` memory): open a lesson, follow a Scripture
  and a WCF link, add the memory card, answer, submit an assessment, print
  the notebook; screenshots read back.
- The web build at the five widths.

## Decisions (Colt, 2026-12-13)

1. Licence of the course text: no preference. It ships with the app under the repository's terms; no separate LICENSE was added.
2. All 21 modules ship, with no "under review" label.
3. One course, first called "Reformed Theological Institute" and renamed **Reformed Doctrine** on 2026-12-14, with three tracks; more tracks to come.
4. Students see the answer key after they submit.
5. The Shorter Catechism course stays first on the page.
6. Course updates ship with app updates.

Colt asked that nothing be handed to an elder: the quotation report is for the build, not for review.

## Progress (2026-12-13)

Built, tested in the desktop app (isolated profile), not committed:

- `tools/build-course.py rti`: reads `reference/courses/rti/*.md` (now `institute.md`, the
  file as Colt sent it), writes `src/features/guide/courses/rti/` (index.json, m01-m21.json,
  t1-t3.json), pins ids in `reference/courses/rti/ids.json`, and writes
  `reference/courses/rti/quotations.txt`. On the current text: 0 errors; 4,536 Scripture and
  1,865 Standards links; 547 block quotations checked, 13 differ, all old spellings the course
  keeps on purpose ("unexcusable", "uncapable", "wilfully", "any thing", "for ever") or places
  where the app's WCF text differs from the 1647 printing the course quotes (WCF 7.3
  "offereth"/"offered", WCF 21.5 "special"/"several" occasions). The course text was not changed.
- App: `src/features/guide/institute/` (data, types, Blocks renderer, course page, reading
  lesson, assessment, print), `AnswerBox.tsx` (shared; now saves while typing and on close),
  course picker in `GuideView.tsx`, progress fields in `course.ts` (`course`, `last`,
  `assessments`), pane title, Today card, "Taught in Guided study" in Confessions on this
  passage, `layOutPanes`/`openBookBeside` in `openStep.ts`.
- Tests: `src/features/guide/institute/institute.test.ts` (16). Full suite 1,097 passed.
- Docs: tutorial (new Guided study section), README, house rules, CHANGELOG (Unreleased).
- Fixed on the way: the chosen course card was never tinted (cardClass's bg-surface won over
  bg-accent-soft).

Not done: the web (PWA) build was not run or checked at phone widths; the JSON is bundled and
lazy-loaded the same way on the web, so it should work, but it is unverified. Search does not
cover course text.

### Adding a module or track later

1. Put the Markdown in `reference/courses/rti/` (replace `institute.md`, or add files; they are
   read in name order as one text).
2. `python tools/build-course.py rti`. It stops on a broken template or a lost id.
3. Read `reference/courses/rti/quotations.txt`.
4. `npx vitest run src/features/guide` (update the counts in institute.test.ts for a new track).

## Tracks 4 to 6 (2026-12-22)

Colt sent `Reformed_Theological_Institute_Tracks_1-6.md`; it replaces `institute.md` (first
heading set to "# Reformed Doctrine"). Tracks 1 to 3 are unchanged in it apart from the
contents list, and their built files came out byte for byte the same. Now 6 tracks, 44
modules, 176 lessons, 44 assessments, 6 examinations; 11,801 Scripture and 3,573 Standards
links; 1,084 block quotations checked, 15 differ (the two new: WCF 7.3 "offereth" again in
Module 32, and Matthew 26:39 "farther"/"further" in Module 42).

The build tool learned four things the new tracks write:

- **A track's opening.** Tracks 4 to 6 say something before their first module: a short lead
  and "### Before you begin this track" with `####` sections (authorship and dates, a
  timeline table, promise and fulfilment). The tool used to drop it silently; it now goes to
  `index.json` as the track's `lead` and `parts`, and the course page shows the lead under the
  track's heading and each part as a closed "Before you begin this track".
- **One "Grading guide" for both parts** (Modules 32 on): `#### Grading guide` with
  `**Part B.**` (the numbered points) and `**Part C.**` (what a satisfactory essay shows for
  each prompt). Read as the two separate guides were; the Part C text shows above the rubric.
- **Module 31's pass mark** is worded "at least 8 of 10 questions in Part A and 4 of 5 in Part
  B"; both wordings are read.
- **Whole chapters after a verse range**: "2 Chronicles 19:8-11, 29 and 30" (Module 33 Lesson
  3). A number past the chapter's last verse that is a chapter of the book is taken as a
  chapter, and the numbers after it too.

One rubric names a standard differently (Module 36: Fairness for Clarity); the test no longer
expects the same five names everywhere, only five named standards.

## The app's texts corrected (2026-12-22)

The quotation check's two wording differences were the app's texts, not the course: the 1647
Confession reads "freely offereth" (7.3) and "Beside ... upon special occasions" (21.5), and
the 1769 KJV reads "a little farther" (Matthew 26:39). Corrected at the source
(`reference/westminster/confession.json`, `bibles/King James Version (1769).xml`) and in the
Catechism course's wsc-20 step that quoted 7.3. What still differs is spelling only: the app's
Confession is in modern spelling ("inexcusable", "incapable", "willfully", "anything",
"forever", "endeavoring"), while the course keeps the 1647 spelling.

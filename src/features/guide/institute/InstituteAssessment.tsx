import { useEffect, useId, useState } from "react";
import { BookOpenCheck, CircleCheck, Printer, RotateCcw, Users } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { cardClass, cx, inputClass, pageClass, sectionLabelClass } from "../../../components/ui/classes";
import { onDesktop } from "../../../lib/platform";
import { AnswerBox } from "../AnswerBox";
import type { AssessmentProgress } from "../course";
import { useGuide } from "../useGuideData";
import { Blocks, Runs } from "./Blocks";
import { assessmentResult, ITEMS, itemFinished, withAssessment, type Item } from "./data";
import { BackToCourse, NextButton, useLessonLinks } from "./InstituteLesson";
import { AssessmentSheet } from "./InstitutePrint";
import type { Assessment } from "./types";

const LETTERS = "ABCD";

function wordCount(text: string | undefined): number {
  return text?.trim() ? text.trim().split(/\s+/).length : 0;
}

/**
 * A module's assessment or a track's examination, marked as the course
 * marks it: Part A by its key, once all ten are answered; Parts B and C by
 * the student, against the grading guide and the rubric, which show once an
 * answer is written. Nothing is locked: an examination can be taken before
 * every module is passed, and any part can be done again.
 */
export function AssessmentView({ item, assessment: a }: { item: Item; assessment: Assessment }) {
  const { state, setState, isLoaded } = useGuide();
  const links = useLessonLinks();
  const radioName = useId();
  const [printing, setPrinting] = useState<"answers" | "blank" | "key" | null>(null);
  const progress = state.assessments?.[a.id];
  const now = () => new Date().toISOString();
  const change = (c: (p: AssessmentProgress) => AssessmentProgress) =>
    setState((prev) => {
      const next = withAssessment(prev, a.id, new Date().toISOString(), c);
      // Passing is recorded once, the first time all three parts are met.
      const p = next.assessments![a.id];
      if (!p.passedAt && assessmentResult(a, p).passed) next.assessments![a.id] = { ...p, passedAt: new Date().toISOString() };
      return next;
    });

  useEffect(() => {
    if (isLoaded && state.current !== a.id) change((p) => p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, a.id]);

  const [picks, setPicks] = useState<number[]>(progress?.picks ?? []);
  const [shown, setShown] = useState(progress?.picks != null);
  const savedPicks = progress?.picks?.join(",") ?? null;
  useEffect(() => {
    if (!progress?.picks) return;
    setPicks(progress.picks);
    setShown(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedPicks]);

  const result = assessmentResult(a, progress);
  const all = a.a.questions.every((_, i) => picks[i] != null);

  // An examination: how many of its track's module assessments are passed.
  const modules = item.kind === "exam" ? ITEMS.filter((it) => it.kind === "assessment" && it.track.n === item.track.n) : [];
  const passedModules = modules.filter((it) => itemFinished(state, it)).length;

  return (
    <div className={pageClass}>
      <BackToCourse />
      <p className={sectionLabelClass}>
        {item.kind === "assessment" ? `Track ${item.track.n} · Module ${item.module.n}. ${item.module.title}` : `Track ${item.track.n}. ${item.track.title}`}
      </p>
      <h1 className="reading-font mb-3 text-2xl font-semibold text-ink">{a.title}</h1>
      <div className="reading-font text-base leading-relaxed text-ink-2">
        <Blocks blocks={a.intro} links={links} />
      </div>
      {item.kind === "exam" && (
        <p className="mt-2 text-sm text-ink-3">
          You have passed {passedModules} of the {modules.length} module assessments in this track.
        </p>
      )}

      {onDesktop && (
        <div className="mb-2 mt-4 flex flex-wrap gap-2">
          <Button icon={Printer} disabled={!progress} onClick={() => setPrinting("answers")} title="Your answers with the key, the grading guide and the rubric, to read with an elder">
            Print my answers
          </Button>
          {state.leader && (
            <>
              <Button icon={Users} onClick={() => setPrinting("blank")}>
                Print a blank copy
              </Button>
              <Button icon={BookOpenCheck} onClick={() => setPrinting("key")}>
                Print the key and guides
              </Button>
            </>
          )}
        </div>
      )}
      {printing && <AssessmentSheet item={item} assessment={a} progress={progress} mode={printing} onDone={() => setPrinting(null)} />}

      <ResultCard a={a} progress={progress} result={result} onElder={(on, name) => change((p) => ({ ...p, elderAt: on ? (p.elderAt ?? now()) : undefined, elder: name }))} />

      {/* Part A */}
      <section aria-labelledby={`${a.id}-a`} className="mb-10 mt-8">
        <h2 id={`${a.id}-a`} className="mb-2 border-b border-line pb-1 text-lg font-semibold text-ink">
          {a.a.title}
        </h2>
        <div className="reading-font text-base text-ink-2">
          <Blocks blocks={a.a.intro} links={links} />
        </div>
        <ol className="mt-4 space-y-6">
          {a.a.questions.map((q, qi) => (
            <li key={qi}>
              <fieldset>
                <legend className="reading-font mb-2 text-base text-ink">
                  <span className="mr-1 font-sans text-sm tabular-nums text-ink-3">{qi + 1}.</span>
                  <Runs runs={q.q} links={links} />
                </legend>
                <div className="space-y-1">
                  {q.choices.map((c, ci) => {
                    const picked = picks[qi] === ci;
                    const right = shown && ci === q.answer;
                    const wrong = shown && picked && ci !== q.answer;
                    return (
                      <label
                        key={ci}
                        className={cx(
                          "flex cursor-pointer items-start gap-2 rounded-md px-2 py-1 text-sm",
                          right ? "bg-accent-soft text-ink" : wrong ? "bg-warn-soft text-ink" : "text-ink-2 hover:bg-hover",
                        )}
                      >
                        <input
                          type="radio"
                          name={`${radioName}-${qi}`}
                          className="mt-1 accent-accent"
                          checked={picked}
                          onChange={() => {
                            setPicks((prev) => Object.assign([...prev], { [qi]: ci }));
                            setShown(false);
                          }}
                        />
                        <span className="w-4 shrink-0 font-semibold text-ink-3">{LETTERS[ci]}.</span>
                        <span>
                          <Runs runs={c} links={links} />
                        </span>
                      </label>
                    );
                  })}
                </div>
                {shown && (
                  <p className="mt-2 rounded-md bg-surface-2 px-3 py-2 text-sm text-ink-2">
                    <span className="font-medium text-ink">
                      {picks[qi] === q.answer ? `Right: ${LETTERS[q.answer]}` : `The answer is ${LETTERS[q.answer]}`} ({q.from}).
                    </span>{" "}
                    <span className="text-ink-3">Why the closest wrong answer is wrong:</span> <Runs runs={q.why} links={links} />
                  </p>
                )}
              </fieldset>
            </li>
          ))}
        </ol>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {!shown ? (
            <Button
              variant="primary"
              disabled={!all}
              onClick={() => {
                const score = a.a.questions.filter((q, i) => picks[i] === q.answer).length;
                setShown(true);
                change((p) => ({ ...p, picks, score }));
              }}
              title={all ? undefined : "Answer every question first"}
            >
              Check my answers
            </Button>
          ) : (
            <Button
              icon={RotateCcw}
              onClick={() => {
                setPicks([]);
                setShown(false);
              }}
            >
              Take Part A again
            </Button>
          )}
          {shown && result.a.score != null && (
            <span className="text-sm text-ink-2">
              {result.a.score} of {result.a.of} right ({result.a.passed ? "passed" : `${result.a.need} needed`})
            </span>
          )}
        </div>
      </section>

      {/* Part B */}
      <section aria-labelledby={`${a.id}-b`} className="mb-10">
        <h2 id={`${a.id}-b`} className="mb-2 border-b border-line pb-1 text-lg font-semibold text-ink">
          {a.b.title}
        </h2>
        <div className="reading-font text-base leading-relaxed text-ink-2">
          <Blocks blocks={a.b.intro} links={links} />
        </div>
        <ol className="mt-4 space-y-8">
          {a.b.questions.map((q, i) => {
            const key = `b${i + 1}`;
            const written = !!progress?.answers[key]?.trim();
            const mark = progress?.marks[key];
            return (
              <li key={i}>
                <p className="reading-font text-base text-ink">
                  <span className="mr-1 font-sans text-sm tabular-nums text-ink-3">{i + 1}.</span>
                  <Runs runs={q.q} links={links} />
                </p>
                <AnswerBox
                  rows={7}
                  label={`Answer to Part B question ${i + 1}`}
                  initial={progress?.answers[key] ?? ""}
                  onSave={(text) => change((p) => ({ ...p, answers: { ...p.answers, [key]: text } }))}
                />
                <p className="text-right text-xs tabular-nums text-ink-4">{wordCount(progress?.answers[key])} words</p>
                {written ? (
                  <div className={cx(cardClass, "mt-2 text-sm")}>
                    <p className="mb-1 font-medium text-ink">Grading guide</p>
                    <p className="text-ink-2">
                      <Runs runs={q.guide} links={links} />
                    </p>
                    <SelfMark
                      label="Does your answer include these points?"
                      value={mark}
                      onChange={(v) => change((p) => ({ ...p, marks: { ...p.marks, [key]: v } }))}
                      yes="Satisfactory"
                      no="Not yet"
                    />
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-ink-3">The grading guide shows here once you have written your answer.</p>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {/* Part C */}
      <section aria-labelledby={`${a.id}-c`} className="mb-10">
        <h2 id={`${a.id}-c`} className="mb-2 border-b border-line pb-1 text-lg font-semibold text-ink">
          {a.c.title}
        </h2>
        <div className="reading-font text-base leading-relaxed text-ink-2">
          <Blocks blocks={a.c.intro} links={links} />
        </div>
        <AnswerBox
          rows={16}
          label={a.c.title}
          placeholder="Write here…"
          initial={progress?.answers.c ?? ""}
          onSave={(text) => change((p) => ({ ...p, answers: { ...p.answers, c: text } }))}
        />
        <p className="text-right text-xs tabular-nums text-ink-4">{wordCount(progress?.answers.c)} words</p>
        {progress?.answers.c?.trim() ? (
          <div className={cx(cardClass, "mt-2 text-sm")}>
            <p className="mb-1 font-medium text-ink">Rubric</p>
            {a.c.guideIntro.length > 0 && (
              <div className="text-ink-2">
                <Blocks blocks={a.c.guideIntro} links={links} />
              </div>
            )}
            <p className="mb-2 text-ink-3">Tick each standard your answer meets. It is satisfactory when it meets all {a.c.rubric.length}.</p>
            <ul className="space-y-2">
              {a.c.rubric.map((r) => {
                const key = `c:${r.name}`;
                return (
                  <li key={r.name}>
                    <label className="flex cursor-pointer items-start gap-2">
                      <input
                        type="checkbox"
                        className="mt-1 accent-accent"
                        checked={!!progress?.marks[key]}
                        onChange={(e) => change((p) => ({ ...p, marks: { ...p.marks, [key]: e.target.checked } }))}
                      />
                      <span className="text-ink-2">
                        <span className="font-medium text-ink">{r.name}.</span> <Runs runs={r.text} links={links} />
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <p className="mt-1 text-xs text-ink-3">The rubric shows here once you have written.</p>
        )}
      </section>

      {a.extra?.map((x) => (
        <section key={x.title} className="mb-8">
          <h2 className="mb-2 border-b border-line pb-1 text-lg font-semibold text-ink">{x.title}</h2>
          <div className="reading-font text-base text-ink-2">
            <Blocks blocks={x.blocks} links={links} />
          </div>
        </section>
      ))}

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-4">
        {progress?.passedAt && (
          <p className="flex items-center gap-1.5 text-sm text-ink-2">
            <CircleCheck className="h-4 w-4 text-accent" aria-hidden="true" /> Passed {new Date(progress.passedAt).toLocaleDateString()}
          </p>
        )}
        <NextButton id={a.id} />
      </div>
    </div>
  );
}

function SelfMark({ label, value, onChange, yes, no }: { label: string; value: boolean | undefined; onChange: (v: boolean) => void; yes: string; no: string }) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      <span className="text-ink-3">{label}</span>
      <Button size="sm" variant={value === true ? "primary" : "secondary"} aria-pressed={value === true} onClick={() => onChange(true)}>
        {yes}
      </Button>
      <Button size="sm" variant={value === false ? "primary" : "secondary"} aria-pressed={value === false} onClick={() => onChange(false)}>
        {no}
      </Button>
    </div>
  );
}

function ResultCard({
  a,
  progress,
  result,
  onElder,
}: {
  a: Assessment;
  progress: AssessmentProgress | undefined;
  result: ReturnType<typeof assessmentResult>;
  onElder: (on: boolean, name: string | undefined) => void;
}) {
  const [name, setName] = useState(progress?.elder ?? "");
  useEffect(() => setName(progress?.elder ?? ""), [progress?.elder]);
  const row = (label: string, ok: boolean, text: string) => (
    <li className="flex items-start gap-2">
      <span className={cx("mt-1 inline-block h-2.5 w-2.5 shrink-0 rounded-full", ok ? "bg-accent" : "border border-line")} aria-hidden="true" />
      <span>
        <span className="font-medium text-ink">{label}</span> <span className="text-ink-2">{text}</span>
        <span className="sr-only">{ok ? " (met)" : " (not yet)"}</span>
      </span>
    </li>
  );
  return (
    <section className={cx("mt-4 rounded-lg border p-3", result.passed ? "border-accent/50 bg-accent-soft" : "border-line bg-surface")} aria-label="Your result">
      <p className="mb-2 font-medium text-ink">{result.passed ? "Passed" : "To pass"}</p>
      <ul className="space-y-1 text-sm">
        {row(
          "Part A:",
          result.a.passed,
          result.a.score == null ? `at least ${result.a.need} of ${result.a.of} right.` : `${result.a.score} of ${result.a.of} right; ${result.a.need} needed.`,
        )}
        {row("Part B:", result.b.passed, `${result.b.satisfactory} of ${result.b.of} answers satisfactory; ${result.b.need} needed.`)}
        {row("Part C:", result.c.passed, `${result.c.met} of the rubric’s ${result.c.of} standards met; all needed.`)}
      </ul>
      <label className="mt-3 flex flex-wrap items-center gap-2 text-sm text-ink-2">
        <input type="checkbox" className="accent-accent" checked={!!progress?.elderAt} onChange={(e) => onElder(e.target.checked, name.trim() || undefined)} />
        I have read my answers with an elder or a mature believer
        {progress?.elderAt && (
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => name !== (progress.elder ?? "") && onElder(true, name.trim() || undefined)}
            placeholder="Name (optional)"
            className={cx(inputClass, "h-7 w-48 text-sm")}
            aria-label="Who you read them with"
          />
        )}
      </label>
      {a.kind === "exam" && !result.passed && <p className="mt-2 text-xs text-ink-3">The course suggests taking this after the track’s module assessments. Nothing here is locked.</p>}
    </section>
  );
}

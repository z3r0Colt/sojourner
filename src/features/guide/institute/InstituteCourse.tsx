import { useState } from "react";
import { ArrowRight, CircleCheck, Printer, Users } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { cardClass, cx } from "../../../components/ui/classes";
import { onDesktop } from "../../../lib/platform";
import { usePaneParams } from "../../../workspace/PaneContext";
import { useGuide } from "../useGuideData";
import { Blocks, Runs } from "./Blocks";
import { INSTITUTE, instituteBegun, itemFinished, itemLabel, itemStarted, itemTitle, ITEMS, lessonTasksDone, nextItem, LESSON_TASKS, type Item } from "./data";
import { useLessonLinks } from "./InstituteLesson";
import { InstituteNotebook } from "./InstitutePrint";

const NO_LINKS = {};

/** The Institute's page: what it is, where the student is, and every track,
 * module, lesson and assessment with what is done and passed. */
export function InstituteCourse() {
  const { state, setState } = useGuide();
  const [, setParams] = usePaneParams("guide");
  const [printing, setPrinting] = useState(false);
  const next = nextItem(state);
  const begun = instituteBegun(state);
  const intro = INSTITUTE.about[0];
  const links = useLessonLinks();

  return (
    <>
      <h1 className="reading-font mb-2 text-2xl font-semibold text-ink">{INSTITUTE.title}</h1>
      {intro && (
        <div className="reading-font mb-4 text-base leading-relaxed text-ink-2">
          <Blocks blocks={intro.blocks.slice(0, 1)} links={NO_LINKS} />
        </div>
      )}
      {next && (
        <div className={cx(cardClass, "mb-6 flex flex-wrap items-center gap-3")}>
          <div className="min-w-[12rem] flex-1">
            <p className="text-xs text-ink-3">
              {itemStarted(state, next) ? "Continue" : "Begin"} · {itemLabel(next)}
            </p>
            <p className="font-medium text-ink">{itemTitle(next)}</p>
          </div>
          <Button variant="primary" icon={ArrowRight} onClick={() => setParams({ lessonId: next.id })}>
            {itemStarted(state, next) ? "Continue" : "Begin"}
          </Button>
        </div>
      )}

      <details className="mb-6 text-sm">
        <summary className="cursor-pointer text-accent hover:underline">About this course and how to use it</summary>
        <div className="reading-font mt-2 text-base leading-relaxed text-ink-2">
          {INSTITUTE.about.map((s, i) => (
            <div key={s.title}>
              {i > 0 && <h2 className="mb-1 mt-4 font-sans text-base font-semibold text-ink">{s.title}</h2>}
              <Blocks blocks={i === 0 ? s.blocks.slice(1) : s.blocks} links={NO_LINKS} />
            </div>
          ))}
        </div>
      </details>

      {onDesktop && (
        <div className="mb-8 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button
            icon={Printer}
            disabled={!begun}
            onClick={() => setPrinting(true)}
            title={begun ? "Your answers to the review questions, the exercises and the assessments, lesson by lesson, to read with an elder" : "Begin a lesson first"}
          >
            Print my notebook
          </Button>
          <label className="flex items-center gap-2 text-sm text-ink-2">
            <input
              type="checkbox"
              className="accent-accent"
              checked={!!state.leader}
              onChange={(e) => setState((prev) => ({ ...prev, leader: e.target.checked }))}
            />
            <Users className="h-4 w-4 text-ink-4" aria-hidden="true" />I lead a class through these lessons
          </label>
        </div>
      )}
      {printing && <InstituteNotebook state={state} onDone={() => setPrinting(false)} />}

      {INSTITUTE.tracks.map((track) => (
        <section key={track.n} className="mb-8" aria-labelledby={`rti-track-${track.n}`}>
          <h2 id={`rti-track-${track.n}`} className="mb-3 text-lg font-semibold text-ink">
            Track {track.n}. {track.title}
          </h2>
          {track.lead && (
            <div className="reading-font mb-3 text-base leading-relaxed text-ink-2">
              <Blocks blocks={track.lead} links={links} />
            </div>
          )}
          {track.parts?.map((part) => (
            <details key={part.title} className="mb-4 text-sm">
              <summary className="cursor-pointer text-accent hover:underline">{part.title}</summary>
              <div className="reading-font mt-2 text-base leading-relaxed text-ink-2">
                <Blocks blocks={part.blocks} links={links} />
              </div>
            </details>
          ))}
          <div className="space-y-4">
            {track.modules.map((m) => (
              <div key={m.id}>
                <h3 className="text-base font-medium text-ink">
                  Module {m.n}. {m.title}
                </h3>
                <p className="mb-2 text-sm text-ink-3">
                  <Runs runs={m.summary} links={NO_LINKS} />
                </p>
                <ul className="divide-y divide-line rounded-lg border border-line">
                  {ITEMS.filter((it) => (it.kind === "lesson" || it.kind === "assessment") && it.module.id === m.id).map((it) => (
                    <ItemRow key={it.id} item={it} onOpen={() => setParams({ lessonId: it.id })} />
                  ))}
                </ul>
              </div>
            ))}
            {track.exam && (
              <ul className="rounded-lg border border-line">
                <ItemRow item={ITEMS.find((it) => it.id === track.exam!.id)!} onOpen={() => setParams({ lessonId: track.exam!.id })} />
              </ul>
            )}
          </div>
        </section>
      ))}
    </>
  );
}

function ItemRow({ item, onOpen }: { item: Item; onOpen: () => void }) {
  const { state } = useGuide();
  const finished = itemFinished(state, item);
  const started = itemStarted(state, item);
  let status: string | null = null;
  if (!finished && started) {
    if (item.kind === "lesson") status = `${lessonTasksDone(state.lessons[item.id])}/${LESSON_TASKS.length}`;
    else {
      const score = state.assessments?.[item.id]?.score;
      status = score != null ? `Part A ${score}/10` : "Begun";
    }
  }
  const label =
    item.kind === "lesson" ? (
      <span className="w-6 shrink-0 text-right text-sm tabular-nums text-ink-3">{item.lesson.n}</span>
    ) : (
      <span className="w-6 shrink-0 text-right text-xs font-semibold text-ink-3" aria-hidden="true">
        ✎
      </span>
    );
  return (
    <li>
      <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-hover">
        {label}
        <span className="min-w-0 flex-1">
          <span className={cx("block text-sm text-ink", item.kind === "lesson" ? "font-medium" : "font-semibold")}>
            {item.kind === "lesson" ? item.lesson.title : item.kind === "assessment" ? `Module ${item.module.n} Assessment` : `Track ${item.track.n} Examination`}
          </span>
        </span>
        {finished ? (
          <CircleCheck className="h-4 w-4 shrink-0 text-accent" aria-label={item.kind === "lesson" ? "Finished" : "Passed"} />
        ) : status ? (
          <span className="shrink-0 text-xs tabular-nums text-ink-3">{status}</span>
        ) : null}
      </button>
    </li>
  );
}


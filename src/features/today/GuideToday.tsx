import { ArrowRight, GraduationCap } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { cardClass, cx } from "../../components/ui/classes";
import { useSetting } from "../../hooks/useSetting";
import { openContent, targetFor } from "../../workspace/openContent";
import { usePane } from "../../workspace/PaneContext";
import { EMPTY_GUIDE, GUIDE_SETTING, courseOf, nextLesson, questionsLabel, stepsDone, type GuideState } from "../guide/course";
import { INSTITUTE, instituteBegun, itemLabel, itemStarted, itemTitle, lessonTasksDone, LESSON_TASKS, nextItem } from "../guide/institute/data";

/** "Continue: Lesson 18, Justification" on Today, for a student who has
 * begun a course of guided study: the course last opened. Nothing shows
 * before then, and nothing counts days. */
export function GuideToday() {
  const [state, , { isLoaded }] = useSetting<GuideState>(GUIDE_SETTING, EMPTY_GUIDE);
  const { id: paneId } = usePane();
  if (!isLoaded) return null;
  const institute = state.current ? courseOf(state.current) === INSTITUTE.id : false;
  const line = institute ? instituteLine(state) : catechismLine(state);
  if (!line) return null;

  return (
    <section aria-labelledby="today-guide" className="mb-7">
      <h2 id="today-guide" className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-3">
        Guided study
      </h2>
      <div className={cx(cardClass, "flex flex-wrap items-center gap-3")}>
        <GraduationCap className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
        <div className="min-w-[12rem] flex-1">
          <p className="text-sm font-medium text-ink">{line.title}</p>
          <p className="text-xs text-ink-3">{line.detail}</p>
        </div>
        <Button variant="primary" icon={ArrowRight} onClick={(e) => openContent("guide", { lessonId: line.id }, { target: targetFor(e, paneId) })}>
          {line.started ? "Continue" : "Begin"}
        </Button>
      </div>
    </section>
  );
}

function catechismLine(state: GuideState) {
  const next = nextLesson(state);
  if (!next || !Object.keys(state.lessons).some((id) => courseOf(id) === "wsc")) return null;
  const progress = state.lessons[next.id];
  const { done, of } = stepsDone(next, progress);
  return {
    id: next.id,
    started: !!progress,
    title: `Lesson ${next.number}: ${next.title}`,
    detail: `${next.review ? "Review of" : "Shorter Catechism"} ${questionsLabel(next)}${progress ? ` · ${done} of ${of} steps done` : ""}`,
  };
}

function instituteLine(state: GuideState) {
  const next = nextItem(state);
  if (!next || !instituteBegun(state)) return null;
  const started = itemStarted(state, next);
  const tasks = next.kind === "lesson" && started ? ` · ${lessonTasksDone(state.lessons[next.id])} of ${LESSON_TASKS.length} done this week` : "";
  return { id: next.id, started, title: itemTitle(next), detail: `${INSTITUTE.title}, ${itemLabel(next)}${tasks}` };
}

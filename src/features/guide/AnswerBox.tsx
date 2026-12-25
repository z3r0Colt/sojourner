import { useEffect, useRef, useState } from "react";
import { cx, textareaClass } from "../../components/ui/classes";

/**
 * A box the student writes in. It saves a moment after typing stops, when it
 * loses focus, and when it goes away (a pane closed mid-essay), so nothing
 * written is lost. While it has the focus, a stored value arriving late does
 * not overwrite what is being typed.
 */
export function AnswerBox({
  initial,
  placeholder,
  onSave,
  rows = 3,
  label = "Your answer",
}: {
  initial: string;
  placeholder?: string;
  onSave: (text: string) => void;
  rows?: number;
  label?: string;
}) {
  const [text, setText] = useState(initial);
  const focused = useRef(false);
  const latest = useRef({ text, initial, onSave });
  latest.current = { text, initial, onSave };

  useEffect(() => {
    if (!focused.current) setText(initial);
  }, [initial]);

  useEffect(() => {
    if (text === initial) return;
    const t = window.setTimeout(() => latest.current.onSave(text), 800);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  useEffect(
    () => () => {
      const { text: t, initial: i, onSave: save } = latest.current;
      if (t !== i) save(t);
    },
    [],
  );

  return (
    <textarea
      value={text}
      onChange={(e) => setText(e.target.value)}
      onFocus={() => (focused.current = true)}
      onBlur={() => {
        focused.current = false;
        if (text !== initial) onSave(text);
      }}
      placeholder={placeholder}
      rows={rows}
      className={cx(textareaClass, "mt-2 w-full")}
      aria-label={label}
    />
  );
}

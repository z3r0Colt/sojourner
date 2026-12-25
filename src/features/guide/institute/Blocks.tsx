import { Fragment, type ReactNode } from "react";
import { cx } from "../../../components/ui/classes";
import { openUrl } from "../../../lib/platform";
import type { Standard } from "../course";
import type { Block, Ref, Run } from "./types";

/**
 * A lesson's text as the build tool wrote it: paragraphs, headings, block
 * quotes, lists and tables. Scripture references open the Bible beside the
 * lesson, Standards references the Confessions; on paper (`print`) both are
 * plain text and web links show their address.
 */

export interface Links {
  onRef?: (r: Ref) => void;
  onStd?: (doc: Standard, n: number, section: number | null) => void;
  print?: boolean;
}

// Links, not buttons: a link wraps like the words around it, so "(" never
// ends a line alone before a reference.
const refClass = "rounded-sm text-accent hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent";

export function Runs({ runs, links }: { runs: Run[]; links: Links }) {
  return (
    <>
      {runs.map((r, i) => (
        <RunView key={i} run={r} links={links} />
      ))}
    </>
  );
}

function RunView({ run, links }: { run: Run; links: Links }): ReactNode {
  if (typeof run === "string") return run;
  if ("br" in run) return <br />;
  if ("b" in run)
    return (
      <strong className="font-semibold text-ink">
        <Runs runs={run.b} links={links} />
      </strong>
    );
  if ("i" in run)
    return (
      <em>
        <Runs runs={run.i} links={links} />
      </em>
    );
  if ("a" in run) {
    if (links.print)
      return (
        <>
          <Runs runs={run.c} links={links} /> ({run.a})
        </>
      );
    // A web page the student chooses to open, in the browser. Nothing is fetched here.
    return (
      <a
        href={run.a}
        className="text-accent hover:underline"
        onClick={(e) => {
          e.preventDefault();
          openUrl(run.a).catch(() => {});
        }}
      >
        <Runs runs={run.c} links={links} />
      </a>
    );
  }
  if ("r" in run) {
    if (links.print || !links.onRef) return run.c;
    const r = run.r;
    return (
      <a href="#" className={refClass} onClick={(e) => (e.preventDefault(), links.onRef!(r))} title={`Open ${run.c} in the Bible`}>
        {run.c}
      </a>
    );
  }
  if (links.print || !links.onStd) return run.c;
  const [doc, n, section] = run.s;
  return (
    <a href="#" className={refClass} onClick={(e) => (e.preventDefault(), links.onStd!(doc, n, section))} title={`Open ${run.c} in the Confessions`}>
      {run.c}
    </a>
  );
}

/** The text of runs, without links or emphasis. */
export function plainText(runs: Run[]): string {
  return runs
    .map((r) => {
      if (typeof r === "string") return r;
      if ("br" in r) return "\n";
      if ("b" in r) return plainText(r.b);
      if ("i" in r) return plainText(r.i);
      if ("a" in r) return plainText(r.c);
      return r.c;
    })
    .join("");
}

export function Blocks({
  blocks,
  links,
  after,
}: {
  blocks: Block[];
  links: Links;
  /** Something to show after a block (an exercise's answer box). */
  after?: (b: Block) => ReactNode;
}) {
  return (
    <>
      {blocks.map((b, i) => (
        <Fragment key={i}>
          <BlockView block={b} links={links} />
          {after?.(b)}
        </Fragment>
      ))}
    </>
  );
}

export function BlockView({ block, links }: { block: Block; links: Links }) {
  const print = links.print;
  switch (block.t) {
    case "p":
      return (
        <p className={cx("my-3", block.turn && !print && "rounded-md border-l-2 border-accent bg-accent-soft px-3 py-2")}>
          <Runs runs={block.c} links={links} />
        </p>
      );
    case "h":
      return (
        <h4 className={print ? undefined : "mb-1 mt-5 text-base font-semibold text-ink"} style={print ? { fontSize: "11.5pt", margin: "10pt 0 2pt" } : undefined}>
          <Runs runs={block.c} links={links} />
        </h4>
      );
    case "q":
      return (
        <blockquote
          className={print ? undefined : "my-3 border-l-2 border-line pl-4 text-ink-2"}
          style={print ? { margin: "6pt 0 6pt 14pt", paddingLeft: "8pt", borderLeft: "1px solid #999" } : undefined}
        >
          {block.c.map((para, i) => (
            <p key={i} className={i > 0 ? "mt-2" : undefined}>
              <Runs runs={para} links={links} />
            </p>
          ))}
        </blockquote>
      );
    case "ol":
    case "ul": {
      const List = block.t;
      return (
        <List
          className={print ? undefined : cx("my-3 space-y-1.5 pl-6", block.t === "ol" ? "list-decimal" : "list-disc")}
          style={print ? { listStyle: block.t === "ol" ? "decimal" : "disc", paddingLeft: "18pt", margin: "4pt 0" } : undefined}
        >
          {block.items.map((it, i) => (
            <li key={i} className={print ? undefined : "pl-1"}>
              <Runs runs={it.c} links={links} />
              {it.sub && <Blocks blocks={it.sub} links={links} />}
            </li>
          ))}
        </List>
      );
    }
    case "table":
      return (
        <div className={print ? undefined : "my-3 overflow-x-auto"}>
          <table
            className={print ? undefined : "w-full border-collapse text-sm"}
            style={print ? { borderCollapse: "collapse", fontSize: "9.5pt", width: "100%" } : undefined}
          >
            <thead>
              <tr>
                {block.head.map((c, i) => (
                  <th
                    key={i}
                    className={print ? undefined : "border border-line bg-surface-2 px-2 py-1 text-left align-top font-semibold text-ink"}
                    style={print ? cellStyle(true) : undefined}
                  >
                    <Runs runs={c} links={links} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((c, ci) => (
                    <td key={ci} className={print ? undefined : "border border-line px-2 py-1 align-top"} style={print ? cellStyle(false) : undefined}>
                      <Runs runs={c} links={links} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

function cellStyle(head: boolean): React.CSSProperties {
  return { border: "1px solid #999", padding: "2pt 4pt", verticalAlign: "top", textAlign: "left", fontWeight: head ? 600 : 400 };
}

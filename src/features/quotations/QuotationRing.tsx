import { useMemo, useState } from "react";
import { cx } from "../../components/ui/classes";
import { isOld, layoutRing, TIES, type Span } from "./quotationRing";
import type { TieKind } from "./quotations";

const THICKNESS = 12;
/** Room outside the circle for the books' short names. */
const NAMES = 34;
/** From the circle to its names, which stand closest together there. */
const NAME_GAP = 6;
/** The least height a name can be read in beside its neighbours. */
const NAME_PX = 10;

const n = (v: number) => v.toFixed(2);
const point = (angle: number, r: number) => `${n(Math.sin(angle) * r)} ${n(-Math.cos(angle) * r)}`;
const large = (s: Span) => (s.end - s.start > Math.PI ? 1 : 0);

/** A piece of the ring between two radii. */
function band(s: Span, inner: number, outer: number): string {
  return `M${point(s.start, outer)}A${outer} ${outer} 0 ${large(s)} 1 ${point(s.end, outer)}L${point(s.end, inner)}A${inner} ${inner} 0 ${large(s)} 0 ${point(s.start, inner)}Z`;
}

/** A ribbon from one stretch of the circle to another, drawn in to its centre. */
function ribbon(a: Span, b: Span, r: number): string {
  return `M${point(a.start, r)}A${r} ${r} 0 0 1 ${point(a.end, r)}Q0 0 ${point(b.start, r)}A${r} ${r} 0 0 1 ${point(b.end, r)}Q0 0 ${point(a.start, r)}Z`;
}

/**
 * The books as a ring, with a ribbon for each pair that share quotations, or
 * allusions.
 * For the eye and the pointer only: the list of books beside it says and does
 * the same for a keyboard, a screen reader, or a thumb too wide for Haggai.
 */
export function QuotationRing({
  kind,
  size,
  selected,
  partner,
  nameOf,
  shortNameOf,
  onPick,
}: {
  kind: TieKind;
  size: number;
  selected: number | null;
  partner: number | null;
  nameOf: (bookId: number) => string;
  shortNameOf: (bookId: number) => string;
  onPick: (bookId: number, partnerId: number | null) => void;
}) {
  const outer = size / 2 - NAMES;
  const inner = outer - THICKNESS;
  const { arcs, ribbons } = useMemo(() => layoutRing(TIES[kind], outer), [kind, outer]);
  const [hover, setHover] = useState<{ book: number; partner: number | null; count: number } | null>(null);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  // What the pointer is on shows over what was chosen, until it leaves.
  const book = hover?.book ?? selected;
  const other = hover ? hover.partner : partner;
  const lit = (r: { ot: number; nt: number }) => book != null && (r.ot === book || r.nt === book) && (other == null || r.ot === other || r.nt === other);
  const shown = new Set(ribbons.filter(lit).flatMap((r) => [r.ot, r.nt]));
  const hue = (bookId: number) => (isOld(bookId) ? "var(--color-group-a)" : "var(--color-group-c)");

  return (
    <div
      className="relative mx-auto"
      style={{ width: size, height: size }}
      aria-hidden="true"
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        setPointer({ x: e.clientX - box.left, y: e.clientY - box.top });
      }}
      onPointerLeave={() => setHover(null)}
    >
      <svg width={size} height={size} viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} className="block select-none">
        {/* The lit ribbons last, over the rest. */}
        {[...ribbons]
          .sort((a, b) => Number(lit(a)) - Number(lit(b)))
          .map((r) => {
            const on = lit(r);
            return (
              <path
                key={`${r.ot}:${r.nt}`}
                data-ribbon={`${r.ot}:${r.nt}`}
                d={ribbon(r.from, r.to, inner - 2)}
                fill={on ? hue(book!) : "var(--color-ink-4)"}
                fillOpacity={on ? 0.55 : book == null ? 0.22 : 0.08}
                // A wider edge than is drawn, so that a ribbon one quotation wide can be hit.
                stroke="transparent"
                strokeWidth={6}
                className="cursor-pointer"
                onPointerEnter={(e) => {
                  if (e.pointerType === "touch") return;
                  const from = selected === r.nt ? r.nt : r.ot;
                  setHover({ book: from, partner: from === r.nt ? r.ot : r.nt, count: r.count });
                }}
                onClick={() => (selected === r.nt ? onPick(r.nt, r.ot) : onPick(r.ot, r.nt))}
              />
            );
          })}
        {arcs.map((arc) => {
          const middle = (arc.slot.start + arc.slot.end) / 2;
          const left = middle > Math.PI;
          const dim = book != null && !shown.has(arc.bookId);
          // On a very small ring, a name with no room waits until its book is lit.
          const named = shown.has(arc.bookId) || (arc.slot.end - arc.slot.start) * (outer + NAME_GAP) >= NAME_PX;
          return (
            <g
              key={arc.bookId}
              data-book={arc.bookId}
              className="cursor-pointer"
              onPointerEnter={(e) =>
                e.pointerType !== "touch" && setHover({ book: arc.bookId, partner: null, count: TIES[kind].books.find((b) => b.bookId === arc.bookId)!.count })
              }
              onClick={() => onPick(arc.bookId, null)}
            >
              <path d={band(arc.slot, inner, size / 2)} fill="transparent" />
              <path d={band(arc, inner, outer)} fill={hue(arc.bookId)} fillOpacity={dim ? 0.3 : 1} />
              {named && (
                <text
                  transform={`translate(${point(middle, outer + NAME_GAP)}) rotate(${n((middle * 180) / Math.PI + (left ? 90 : -90))})`}
                  textAnchor={left ? "end" : "start"}
                  dominantBaseline="central"
                  fontSize={11}
                  className={cx(book === arc.bookId ? "fill-ink font-semibold" : dim ? "fill-ink-4" : "fill-ink-2")}
                >
                  {shortNameOf(arc.bookId)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {hover && (
        <div
          className="pointer-events-none absolute z-10 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-xs leading-snug text-bg shadow-lg"
          style={{ left: pointer.x, top: pointer.y + 18, transform: pointer.x > size / 2 ? "translateX(-100%)" : undefined }}
        >
          <span className="font-semibold">{hover.count}</span> {hover.count === 1 ? kind.slice(0, -1) : kind}{" "}
          {hover.partner == null ? `${isOld(hover.book) ? toOld(kind) : "in"} ${nameOf(hover.book)}` : `${toOld(kind)} ${between(hover.book, hover.partner, nameOf)}`}
        </div>
      )}
    </div>
  );
}

/** A quotation of the Psalms, but an allusion to them. */
export const toOld = (kind: TieKind) => (kind === "allusions" ? "to" : "of");

/** "Psalms in Hebrews", whichever of the two was chosen. */
export function between(a: number, b: number, nameOf: (bookId: number) => string): string {
  return isOld(a) ? `${nameOf(a)} in ${nameOf(b)}` : `${nameOf(b)} in ${nameOf(a)}`;
}

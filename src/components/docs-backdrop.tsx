/*
 * Decorative landing backdrop: small "documents" (a note, a flow diagram, an HTML page)
 * drift slowly upward at different depths over a soft aurora and a dot grid.
 * Pure markup and CSS, no script. Motion stops for people who prefer reduced motion
 * (see globals.css). Put it in a `relative overflow-hidden` parent, content above it.
 */

type Kind = "note" | "flow" | "page";
type Depth = "far" | "mid" | "near";

interface DocCard {
  /** Left edge, percent of the width. */
  x: number;
  /** Where the card rests when motion is off, percent of the height. */
  y: number;
  /** Width in rem. */
  w: number;
  /** Seconds for one trip from bottom to top. */
  dur: number;
  /** Fraction of the trip already done at load, so cards start spread out. */
  start: number;
  /** Seconds for one left-right sway. */
  sway: number;
  kind: Kind;
  depth: Depth;
}

const CARDS: DocCard[] = [
  { x: 3, y: 62, w: 9, dur: 56, start: 0.1, sway: 7, kind: "note", depth: "mid" },
  { x: 14, y: 20, w: 6.5, dur: 74, start: 0.55, sway: 9, kind: "flow", depth: "far" },
  { x: 22, y: 78, w: 11, dur: 48, start: 0.8, sway: 8, kind: "page", depth: "near" },
  { x: 33, y: 8, w: 7, dur: 70, start: 0.35, sway: 10, kind: "note", depth: "far" },
  { x: 41, y: 55, w: 8.5, dur: 60, start: 0.95, sway: 6.5, kind: "flow", depth: "mid" },
  { x: 52, y: 85, w: 6.5, dur: 78, start: 0.2, sway: 9.5, kind: "page", depth: "far" },
  { x: 60, y: 30, w: 11, dur: 46, start: 0.65, sway: 7.5, kind: "note", depth: "near" },
  { x: 70, y: 70, w: 8.5, dur: 58, start: 0.45, sway: 8.5, kind: "page", depth: "mid" },
  { x: 79, y: 12, w: 7, dur: 72, start: 0.85, sway: 10.5, kind: "flow", depth: "far" },
  { x: 86, y: 48, w: 10, dur: 50, start: 0.05, sway: 7, kind: "flow", depth: "near" },
  { x: 93, y: 82, w: 7.5, dur: 64, start: 0.6, sway: 9, kind: "note", depth: "mid" },
  { x: 8, y: 40, w: 6, dur: 80, start: 0.75, sway: 11, kind: "page", depth: "far" },
  { x: 47, y: 18, w: 9, dur: 54, start: 0.3, sway: 8, kind: "page", depth: "mid" },
  { x: 66, y: 5, w: 6, dur: 82, start: 0.5, sway: 10, kind: "note", depth: "far" },
];

function Line({ w, strong = false }: { w: number; strong?: boolean }) {
  return <span className={`dc-line ${strong ? "dc-line-strong" : ""}`} style={{ width: `${w}%` }} />;
}

function Note() {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5">
        <span className="dc-chip">MD</span>
        <Line w={52} strong />
      </div>
      <Line w={96} />
      <Line w={84} />
      <Line w={92} />
      <Line w={58} />
    </div>
  );
}

function Flow() {
  return (
    <div className="flex flex-col items-center gap-0">
      <div className="flex w-full items-center">
        <span className="dc-node" />
        <span className="dc-link" />
        <span className="dc-node" />
      </div>
      <span className="dc-link-v" />
      <span className="dc-node dc-node-accent" />
    </div>
  );
}

function Page() {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1">
        <span className="dc-dot" />
        <span className="dc-dot" />
        <span className="dc-dot" />
        <span className="dc-chip ml-auto">HTML</span>
      </div>
      <div className="dc-block" />
      <Line w={80} />
      <Line w={64} />
    </div>
  );
}

const BODY: Record<Kind, () => React.ReactNode> = {
  note: () => <Note />,
  flow: () => <Flow />,
  page: () => <Page />,
};

export function DocsBackdrop() {
  return (
    <div className="dc-backdrop" aria-hidden>
      <div className="dc-dots" />
      <div className="dc-aurora dc-aurora-a" />
      <div className="dc-aurora dc-aurora-b" />
      {CARDS.map((c) => (
        <div
          key={`${c.x}-${c.y}`}
          className={`dc-card dc-${c.depth}`}
          style={
            {
              "--x": `${c.x}%`,
              "--y": `${c.y}%`,
              "--w": `${c.w}rem`,
              "--dur": `${c.dur}s`,
              "--delay": `${-(c.dur * c.start)}s`,
              "--sway": `${c.sway}s`,
            } as React.CSSProperties
          }
        >
          <div className="dc-sway">{BODY[c.kind]()}</div>
        </div>
      ))}
      <div className="dc-vignette" />
    </div>
  );
}

/*
 * Decorative isometric scene: a faint floor grid, floating cubes and dashed
 * "flow" lines, with two soft glows drifting behind. Pure SVG and CSS, no
 * script. Motion stops for people who prefer reduced motion (see globals.css).
 * Put it inside a `relative overflow-hidden` parent and keep content above it.
 */

interface Cube {
  x: number;
  y: number;
  size: number;
  /** Seconds. Negative start delays desynchronise the bobbing. */
  delay: number;
  duration: number;
  tone: "accent" | "neutral";
}

const CUBES: Cube[] = [
  { x: 130, y: 200, size: 46, delay: -0.5, duration: 7, tone: "accent" },
  { x: 340, y: 120, size: 30, delay: -2.4, duration: 6, tone: "neutral" },
  { x: 250, y: 520, size: 58, delay: -1.1, duration: 8, tone: "neutral" },
  { x: 90, y: 650, size: 34, delay: -3.2, duration: 6.5, tone: "accent" },
  { x: 520, y: 665, size: 40, delay: -1.8, duration: 7.5, tone: "accent" },
  { x: 650, y: 95, size: 36, delay: -0.3, duration: 7, tone: "neutral" },
  { x: 870, y: 150, size: 52, delay: -2.9, duration: 8.5, tone: "accent" },
  { x: 1050, y: 270, size: 34, delay: -1.4, duration: 6.2, tone: "neutral" },
  { x: 1090, y: 560, size: 56, delay: -0.9, duration: 7.8, tone: "accent" },
  { x: 905, y: 665, size: 36, delay: -3.6, duration: 6.8, tone: "neutral" },
  { x: 470, y: 320, size: 24, delay: -2.1, duration: 6.4, tone: "accent" },
  { x: 790, y: 455, size: 26, delay: -1.6, duration: 7.2, tone: "neutral" },
];

/** Dashed paths that only use isometric directions (slope 1/2), so they sit on the grid. */
const FLOWS = [
  "M 50 430 L 300 555 L 430 490 L 600 575",
  "M 700 215 L 840 285 L 960 225 L 1150 320",
  "M 580 745 L 760 655 L 900 725 L 1110 620",
  "M 90 160 L 250 240 L 390 170 L 520 235",
];

const GRID_STEP = 100;

function gridPath(): string {
  const parts: string[] = [];
  // Both families have slope +/- 1/2 (2:1 isometric). Wide ranges cover any crop of the viewBox.
  for (let x = -1600; x <= 1200; x += GRID_STEP) parts.push(`M ${x} 0 L ${x + 1600} 800`);
  for (let x = 0; x <= 2800; x += GRID_STEP) parts.push(`M ${x} 0 L ${x - 1600} 800`);
  return parts.join(" ");
}

function CubeShape({ cube }: { cube: Cube }) {
  const { x, y, size: s } = cube;
  const h = s * 0.9;
  const floor = y + h + s * 0.5 + 26;
  const top = `${x},${y - s / 2} ${x + s},${y} ${x},${y + s / 2} ${x - s},${y}`;
  const left = `${x - s},${y} ${x},${y + s / 2} ${x},${y + s / 2 + h} ${x - s},${y + h}`;
  const right = `${x},${y + s / 2} ${x + s},${y} ${x + s},${y + h} ${x},${y + s / 2 + h}`;
  const shadow = `${x},${floor - s * 0.3} ${x + s * 0.9},${floor} ${x},${floor + s * 0.3} ${x - s * 0.9},${floor}`;
  const tone = cube.tone === "accent" ? "iso-accent" : "iso-neutral";

  return (
    <g className={tone}>
      <polygon className="iso-shadow" points={shadow} />
      <g
        className="iso-float"
        style={{ "--t": `${cube.duration}s`, "--d": `${cube.delay}s` } as React.CSSProperties}
      >
        <polygon className="iso-left" points={left} />
        <polygon className="iso-right" points={right} />
        <polygon className="iso-top" points={top} />
      </g>
    </g>
  );
}

export function IsoBackdrop() {
  return (
    <div className="iso-backdrop pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="iso-glow iso-glow-a" />
      <div className="iso-glow iso-glow-b" />
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
      >
        <path className="iso-grid" d={gridPath()} />
        {FLOWS.map((d) => (
          <path key={d} className="iso-flow" d={d} />
        ))}
        {CUBES.map((cube) => (
          <CubeShape key={`${cube.x}-${cube.y}`} cube={cube} />
        ))}
      </svg>
    </div>
  );
}

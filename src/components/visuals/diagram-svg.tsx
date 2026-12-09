/**
 * Renders a canvas scene from the diagram DSL as SVG. Every element and path
 * is built here from validated numbers; no markup from data is ever injected.
 * Pure (no hooks), so it renders on the server, in the browser, and later
 * into PDF exports.
 */
import type { Annotation, CanvasScene, DiagramShape } from "@/lib/visuals/schema";

const W = 400;
const PAD = 18;

/** Theme colours; defaults follow the app's CSS tokens. */
export type DiagramTheme = {
  accent: string;
  ink: string;
  muted: string;
  board: string;
  page: string;
};
export const CSS_THEME: DiagramTheme = {
  accent: "var(--brand-strong, #B4471F)",
  ink: "var(--foreground, #22222A)",
  muted: "var(--muted-foreground, #6B6B76)",
  board: "#FFFFFF",
  page: "var(--canvas, #F6F5F2)",
};

const f = (n: number) => Number(n.toFixed(2));

/** White underlay drawn beneath accent marks so they stay visible on any colour. */
const HALO = { fill: "none", stroke: "#FFFFFF", strokeOpacity: 0.85 } as const;

function polygonPoints(cx: number, cy: number, rx: number, ry: number, n: number, inner?: number) {
  const pts: string[] = [];
  const count = inner ? n * 2 : n;
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count;
    const k = inner && i % 2 === 1 ? inner : 1;
    pts.push(`${f(cx + rx * k * Math.sin(a))},${f(cy - ry * k * Math.cos(a))}`);
  }
  return pts.join(" ");
}

/** A smooth, slightly irregular closed curve inside the box: stands in for free-form parts. */
function blobPath(cx: number, cy: number, rx: number, ry: number) {
  const wobble = [1, 0.86, 0.97, 0.82, 1, 0.9, 0.84, 0.95];
  const pts = wobble.map((k, i) => {
    const a = (Math.PI * 2 * i) / wobble.length;
    return [cx + rx * k * Math.sin(a), cy - ry * k * Math.cos(a)] as const;
  });
  const mid = (a: readonly [number, number], b: readonly [number, number]) =>
    [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const;
  const start = mid(pts.at(-1)!, pts[0]!);
  let d = `M${f(start[0])},${f(start[1])}`;
  pts.forEach((p, i) => {
    const m = mid(p, pts[(i + 1) % pts.length]!);
    d += ` Q${f(p[0])},${f(p[1])} ${f(m[0])},${f(m[1])}`;
  });
  return `${d} Z`;
}

function Shape(props: { s: DiagramShape; H: number; theme: DiagramTheme }) {
  if (props.s.emphasis !== "outline" || props.s.shape === "text") return <ShapeBody {...props} />;
  return (
    <g>
      <ShapeBody {...props} halo />
      <ShapeBody {...props} />
    </g>
  );
}

function ShapeBody({
  s,
  H,
  theme,
  halo = false,
}: {
  s: DiagramShape;
  H: number;
  theme: DiagramTheme;
  halo?: boolean;
}) {
  const x = s.box.x * W;
  const y = s.box.y * H;
  const w = s.box.width * W;
  const h = s.box.height * H;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const outline = s.emphasis === "outline";
  const style = halo
    ? { ...HALO, strokeWidth: 4 }
    : outline
      ? { fill: "none", stroke: theme.accent, strokeWidth: 1.5, strokeDasharray: "5 4" }
      : {
          fill: s.fill ?? "none",
          stroke: s.stroke ?? "none",
          strokeWidth: s.stroke ? s.strokeWidth : 0,
          opacity: s.emphasis === "context" ? 0.4 : 1,
        };

  switch (s.shape) {
    case "rect":
      return (
        <rect
          x={f(x)}
          y={f(y)}
          width={f(w)}
          height={f(h)}
          rx={f((s.corner ?? 0) * Math.min(w, h))}
          style={style}
        />
      );
    case "ellipse":
      return <ellipse cx={f(cx)} cy={f(cy)} rx={f(w / 2)} ry={f(h / 2)} style={style} />;
    case "polygon":
      return <polygon points={polygonPoints(cx, cy, w / 2, h / 2, s.sides ?? 6)} style={style} />;
    case "star":
      return (
        <polygon points={polygonPoints(cx, cy, w / 2, h / 2, s.sides ?? 5, 0.45)} style={style} />
      );
    case "line":
      return (
        <line
          x1={f(x)}
          y1={f(y)}
          x2={f(x + w)}
          y2={f(y + h)}
          style={
            halo
              ? { ...style, strokeWidth: 4 }
              : {
                  ...style,
                  fill: "none",
                  stroke: outline ? theme.accent : (s.stroke ?? "#1A1A1A"),
                  strokeWidth: Math.max(1, s.strokeWidth),
                }
          }
        />
      );
    case "text": {
      const text = s.text ?? s.name;
      const size = Math.max(6, Math.min(h * 0.75, (w / Math.max(1, text.length)) * 1.7));
      return (
        <text
          x={f(cx)}
          y={f(cy)}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={f(size)}
          fontFamily="ui-sans-serif, system-ui, sans-serif"
          fontWeight={600}
          style={
            outline
              ? { fill: "none", stroke: theme.accent, strokeWidth: 0.75, strokeDasharray: "3 2" }
              : { fill: s.fill ?? s.stroke ?? "#1A1A1A", opacity: style.opacity }
          }
        >
          {text}
        </text>
      );
    }
    default:
      return <path d={blobPath(cx, cy, w / 2, h / 2)} style={style} />;
  }
}

const PILL_FONT = 11;
const textWidth = (t: string, size = PILL_FONT) => t.length * size * 0.6 + 12;

function Pill({
  x,
  y,
  text,
  theme,
  anchor = "start",
}: {
  x: number;
  y: number;
  text: string;
  theme: DiagramTheme;
  anchor?: "start" | "middle";
}) {
  const w = textWidth(text);
  const left = Math.min(W + PAD - w - 2, Math.max(-PAD + 2, anchor === "middle" ? x - w / 2 : x));
  return (
    <g>
      <rect
        x={f(left)}
        y={f(y - 9)}
        width={f(w)}
        height={18}
        rx={9}
        style={{ fill: theme.accent }}
      />
      <text
        x={f(left + w / 2)}
        y={f(y)}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={PILL_FONT}
        fontFamily="ui-sans-serif, system-ui, sans-serif"
        fontWeight={600}
        style={{ fill: "#FFFFFF" }}
      >
        {text}
      </text>
    </g>
  );
}

function Cursor({
  x,
  y,
  action,
  theme,
}: {
  x: number;
  y: number;
  action: "click" | "drag" | "release";
  theme: DiagramTheme;
}) {
  const pointer = `M${f(x)},${f(y)} l0,17 l4.5,-4.2 l3.2,7.2 l3,-1.4 l-3.2,-7 l6.2,-0.4 Z`;
  return (
    <g>
      {action !== "drag" && (
        <circle cx={f(x)} cy={f(y)} r={9} style={{ ...HALO, strokeWidth: 5 }} />
      )}
      {action === "click" && (
        <circle
          cx={f(x)}
          cy={f(y)}
          r={9}
          style={{ fill: "none", stroke: theme.accent, strokeWidth: 2 }}
        />
      )}
      {action === "release" && (
        <circle
          cx={f(x)}
          cy={f(y)}
          r={9}
          style={{ fill: "none", stroke: theme.accent, strokeWidth: 1.5, strokeDasharray: "2 3" }}
        />
      )}
      {action === "drag" && (
        <circle cx={f(x)} cy={f(y)} r={5} style={{ fill: theme.accent, opacity: 0.35 }} />
      )}
      <path
        d={pointer}
        style={{ fill: "#FFFFFF", stroke: "#111111", strokeWidth: 1.2, strokeLinejoin: "round" }}
      />
    </g>
  );
}

function AnnotationView({ a, H, theme }: { a: Annotation; H: number; theme: DiagramTheme }) {
  const px = (p: { x: number; y: number }) => ({ x: p.x * W, y: p.y * H });
  switch (a.type) {
    case "cursor": {
      const p = px(a.at);
      return <Cursor x={p.x} y={p.y} action={a.action} theme={theme} />;
    }
    case "arrow": {
      const from = px(a.from);
      const to = px(a.to);
      const angle = Math.atan2(to.y - from.y, to.x - from.x);
      const head = (d: number) =>
        `${f(to.x - 10 * Math.cos(angle + d))},${f(to.y - 10 * Math.sin(angle + d))}`;
      return (
        <g style={{ stroke: theme.accent, fill: theme.accent }}>
          <line
            x1={f(from.x)}
            y1={f(from.y)}
            x2={f(to.x)}
            y2={f(to.y)}
            style={{ ...HALO, strokeWidth: 5 }}
          />
          <line
            x1={f(from.x)}
            y1={f(from.y)}
            x2={f(to.x)}
            y2={f(to.y)}
            style={{ strokeWidth: 2 }}
          />
          <polygon
            points={`${f(to.x)},${f(to.y)} ${head(0.45)} ${head(-0.45)}`}
            style={{ strokeWidth: 0 }}
          />
        </g>
      );
    }
    case "keycap": {
      const p = px(a.at);
      const label = a.keys.join(" + ");
      const w = textWidth(label, 12) + 6;
      const left = Math.min(W + PAD - w - 2, p.x);
      return (
        <g>
          <rect
            x={f(left)}
            y={f(p.y)}
            width={f(w)}
            height={24}
            rx={5}
            style={{ fill: "#FFFFFF", stroke: theme.ink, strokeWidth: 1.2 }}
          />
          <rect
            x={f(left)}
            y={f(p.y + 20)}
            width={f(w)}
            height={4}
            rx={2}
            style={{ fill: theme.ink, opacity: 0.25 }}
          />
          <text
            x={f(left + w / 2)}
            y={f(p.y + 11)}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={12}
            fontFamily="ui-monospace, monospace"
            style={{ fill: theme.ink }}
          >
            {label}
          </text>
        </g>
      );
    }
    case "swatch": {
      const p = px(a.at);
      return (
        <g>
          <rect
            x={f(p.x - 10)}
            y={f(p.y - 10)}
            width={20}
            height={20}
            rx={4}
            style={{ fill: a.hex, stroke: theme.ink, strokeWidth: 1 }}
          />
          <Pill x={p.x + 16} y={p.y} text={a.text} theme={theme} />
        </g>
      );
    }
    case "label": {
      const p = px(a.at);
      return <Pill x={p.x} y={p.y} text={a.text} theme={theme} anchor="middle" />;
    }
    case "highlight": {
      const x = a.box.x * W - 4;
      const y = a.box.y * H - 4;
      const w = a.box.width * W + 8;
      const h = a.box.height * H + 8;
      return (
        <g>
          <rect
            x={f(x)}
            y={f(y)}
            width={f(w)}
            height={f(h)}
            rx={4}
            style={{ ...HALO, strokeWidth: 5 }}
          />
          <rect
            x={f(x)}
            y={f(y)}
            width={f(w)}
            height={f(h)}
            rx={4}
            style={{ fill: "none", stroke: theme.accent, strokeWidth: 2, strokeDasharray: "6 4" }}
          />
          <Pill x={x} y={Math.max(-PAD + 10, y - 12)} text={a.text} theme={theme} />
        </g>
      );
    }
  }
}

/** Plain-language description of the scene, for screen readers. */
export function describeScene(scene: CanvasScene): string {
  const focus = scene.shapes.filter((s) => s.emphasis === "focus").map((s) => s.name);
  const context = scene.shapes.filter((s) => s.emphasis === "context").map((s) => s.name);
  const parts = [
    scene.shapes.length === 0 ? "An empty artboard." : null,
    focus.length ? `Shown: ${focus.join(", ")}.` : null,
    context.length ? `Faded: ${context.join(", ")}.` : null,
    scene.shapes.some((s) => s.emphasis === "outline")
      ? "A dashed outline shows the shape being dragged."
      : null,
    ...scene.annotations.map((a) =>
      a.type === "keycap"
        ? `Hold ${a.keys.join(" + ")}.`
        : a.type === "swatch"
          ? `Colour: ${a.text}.`
          : a.type === "cursor"
            ? `Pointer: ${a.action}.`
            : null,
    ),
  ];
  return parts.filter(Boolean).join(" ");
}

export function DiagramSvg({
  scene,
  label,
  theme = CSS_THEME,
  className,
}: {
  scene: CanvasScene;
  label: string;
  theme?: DiagramTheme;
  className?: string;
}) {
  const H = Math.round(W / scene.aspect);
  return (
    <svg
      viewBox={`${-PAD} ${-PAD} ${W + PAD * 2} ${H + PAD * 2}`}
      role="img"
      aria-label={label}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <desc>{describeScene(scene)}</desc>
      <rect
        x={-PAD}
        y={-PAD}
        width={W + PAD * 2}
        height={H + PAD * 2}
        style={{ fill: theme.page }}
      />
      <rect
        x={0}
        y={0}
        width={W}
        height={H}
        style={{ fill: theme.board, stroke: theme.muted, strokeWidth: 0.5, strokeOpacity: 0.5 }}
      />
      {scene.shapes.map((s, i) => (
        <Shape key={i} s={s} H={H} theme={theme} />
      ))}
      {scene.annotations.map((a, i) => (
        <AnnotationView key={i} a={a} H={H} theme={theme} />
      ))}
    </svg>
  );
}

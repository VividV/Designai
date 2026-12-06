import { Check, MousePointer2, RotateCw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Kbd } from "@/components/ui/kbd";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const steps = [
  { title: "Set up your artboard", done: true },
  { title: "Draw one petal", done: true },
  { title: "Rotate copies around the centre", current: true },
  { title: "Merge with Shape Builder" },
  { title: "Add the flower centre" },
  { title: "Apply your colour palette" },
];

/** Petal diagram: one petal, rotated copies, and the rotate origin. */
function RotateDiagram() {
  const angles = [45, 90, 135, 180, 225, 270, 315];
  return (
    <svg
      viewBox="0 0 240 200"
      role="img"
      aria-labelledby="rotate-diagram-title"
      className="h-auto w-full"
    >
      <title id="rotate-diagram-title">
        Diagram: one petal shape is copied and rotated in 45 degree steps around a shared centre
        point to form a flower.
      </title>
      <g transform="translate(120 100)">
        {angles.map((a) => (
          <ellipse
            key={a}
            cx="0"
            cy="-42"
            rx="15"
            ry="34"
            transform={`rotate(${a})`}
            className="fill-none stroke-muted-foreground/50"
            strokeWidth="1.25"
            strokeDasharray="3 3"
          />
        ))}
        <ellipse
          cx="0"
          cy="-42"
          rx="15"
          ry="34"
          className="fill-brand/15 stroke-brand"
          strokeWidth="1.75"
        />
        {/* anchor points on the selected petal */}
        {[
          [0, -76],
          [15, -42],
          [0, -8],
          [-15, -42],
        ].map(([x, y]) => (
          <rect
            key={`${x}${y}`}
            x={x - 3}
            y={y - 3}
            width="6"
            height="6"
            className="fill-card stroke-brand"
            strokeWidth="1.5"
          />
        ))}
        {/* rotate origin */}
        <circle r="5" className="fill-none stroke-foreground" strokeWidth="1.25" />
        <path d="M-9 0H9M0 -9V9" className="stroke-foreground" strokeWidth="1.25" />
        <path
          d="M34 -58 A 67 67 0 0 1 58 -34"
          className="fill-none stroke-foreground"
          strokeWidth="1.5"
          markerEnd="url(#arrow)"
        />
        <text x="44" y="-62" className="fill-foreground font-mono text-[9px]">
          45°
        </text>
      </g>
      <defs>
        <marker
          id="arrow"
          viewBox="0 0 8 8"
          refX="5"
          refY="4"
          markerWidth="7"
          markerHeight="7"
          orient="auto"
        >
          <path d="M0 0L8 4L0 8z" className="fill-foreground" />
        </marker>
      </defs>
    </svg>
  );
}

export function WorkspacePreview({ className }: { className?: string }) {
  return (
    <figure className={cn("relative", className)}>
      <div className="overflow-hidden rounded-2xl border bg-card shadow-lifted">
        {/* window chrome */}
        <div className="flex items-center justify-between border-b px-4 py-2.5">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-muted-foreground/25" />
            <span className="size-2.5 rounded-full bg-muted-foreground/25" />
            <span className="size-2.5 rounded-full bg-muted-foreground/25" />
          </div>
          <p className="text-xs font-medium text-muted-foreground">Eight-petal flower · Beginner</p>
          <span className="w-10" aria-hidden="true" />
        </div>

        <div className="grid md:grid-cols-[180px_1fr_190px]">
          {/* steps */}
          <div className="hidden border-r p-4 md:block">
            <p className="mb-1 text-xs font-medium text-muted-foreground">Progress</p>
            <Progress value={33} className="mb-4 h-1.5" aria-label="Tutorial progress" />
            <ol className="space-y-1">
              {steps.map((s, i) => (
                <li
                  key={s.title}
                  className={cn(
                    "flex items-start gap-2 rounded-md px-2 py-1.5 text-xs",
                    s.current && "bg-accent font-medium text-accent-foreground",
                    !s.current && !s.done && "text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "mt-px flex size-4 shrink-0 items-center justify-center rounded-full border text-[9px]",
                      s.done && "border-success bg-success text-success-foreground",
                      s.current && "border-brand text-brand-strong",
                    )}
                  >
                    {s.done ? <Check className="size-2.5" strokeWidth={3} /> : i + 1}
                  </span>
                  {s.title}
                </li>
              ))}
            </ol>
          </div>

          {/* instructions */}
          <div className="space-y-3 p-5">
            <div className="flex items-center gap-2">
              <Badge variant="brand">Step 3 of 6</Badge>
              <span className="text-xs text-muted-foreground">~4 min</span>
            </div>
            <p className="font-semibold tracking-tight">Rotate copies around the centre</p>
            <div className="bg-artboard rounded-xl border p-2">
              <RotateDiagram />
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Select your petal, press <strong className="text-foreground">R</strong>, then{" "}
              <strong className="text-foreground">Alt-click</strong> the centre point to open the
              Rotate dialog. Enter 45° and click <strong className="text-foreground">Copy</strong>.
            </p>
          </div>

          {/* tool panel */}
          <div className="hidden space-y-4 border-l bg-subtle p-4 md:block">
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">Tool</p>
              <div className="flex items-center gap-2 text-sm font-medium">
                <span className="flex size-7 items-center justify-center rounded-md border bg-card">
                  <RotateCw className="size-3.5" />
                </span>
                Rotate Tool
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">Shortcut</p>
              <Kbd keys={["R"]} />
            </div>
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">Repeat last action</p>
              <Kbd keys={["Ctrl", "D"]} />
            </div>
            <div className="rounded-lg border bg-card p-2.5 text-[11px] leading-relaxed text-muted-foreground">
              <MousePointer2 className="mb-1 size-3.5 text-brand-strong" />
              Tip: after the first copy, press Ctrl + D six times to finish the flower.
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs text-muted-foreground">
        Illustrative example of a generated tutorial step. Diagrams are drawn by DesignTutor, not
        screenshots of Adobe Illustrator.
      </figcaption>
    </figure>
  );
}

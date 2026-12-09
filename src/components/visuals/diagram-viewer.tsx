"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { DiagramSvg } from "@/components/visuals/diagram-svg";
import { ToolCard } from "@/components/visuals/tool-card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { StepVisual } from "@/lib/visuals/schema";

/** Step-through viewer for a step's frames. Arrow keys move between frames. */
export function DiagramViewer({ visual, title }: { visual: StepVisual; title: string }) {
  const [index, setIndex] = useState(0);
  const count = visual.frames.length;
  const frame = visual.frames[Math.min(index, count - 1)]!;
  const go = (i: number) => setIndex(Math.max(0, Math.min(count - 1, i)));

  return (
    <figure
      className="grid gap-3 rounded-xl border bg-card p-3"
      aria-roledescription="diagram"
      aria-label={`${title}: diagram`}
      tabIndex={count > 1 ? 0 : undefined}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          go(index + 1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          go(index - 1);
        }
      }}
    >
      <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-lg">
        {frame.scene.type === "tool" ? (
          <div className="w-full">
            <ToolCard scene={frame.scene} />
          </div>
        ) : (
          <DiagramSvg
            scene={frame.scene}
            label={`${frame.label}: ${frame.caption}`}
            className="h-auto max-h-[22rem] w-full"
          />
        )}
      </div>
      <figcaption className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
        <p className="text-sm" aria-live="polite">
          <span className="font-semibold">
            {count > 1 && `${index + 1}. `}
            {frame.label}
          </span>{" "}
          <span className="text-muted-foreground">{frame.caption}</span>
        </p>
        {count > 1 && (
          <div className="flex items-center gap-2 justify-self-end">
            <Button
              size="icon"
              variant="outline"
              className="size-8"
              onClick={() => go(index - 1)}
              disabled={index === 0}
              aria-label="Previous picture"
            >
              <ChevronLeft />
            </Button>
            <div className="flex items-center gap-1">
              {visual.frames.map((f, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Picture ${i + 1} of ${count}: ${f.label}`}
                  aria-current={i === index ? "step" : undefined}
                  className={cn(
                    "size-2.5 rounded-full transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                    i === index ? "bg-brand-strong" : "bg-border hover:bg-muted-foreground/40",
                  )}
                />
              ))}
            </div>
            <Button
              size="icon"
              variant="outline"
              className="size-8"
              onClick={() => go(index + 1)}
              disabled={index === count - 1}
              aria-label="Next picture"
            >
              <ChevronRight />
            </Button>
          </div>
        )}
      </figcaption>
      <p className="text-[11px] text-muted-foreground">
        Simplified diagram drawn from your design’s analysis — not a screenshot of Illustrator.
      </p>
    </figure>
  );
}

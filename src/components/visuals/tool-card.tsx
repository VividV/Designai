import { ChevronRight, Keyboard, Layers, MapPin, MousePointerClick } from "lucide-react";

import { Kbd } from "@/components/ui/kbd";
import type { ToolScene } from "@/lib/visuals/schema";

/** The "annotated tool" frame: how to pick the tool, all from the knowledge base. */
export function ToolCard({ scene }: { scene: ToolScene }) {
  return (
    <div className="grid h-full content-center gap-4 rounded-xl bg-canvas p-5 text-sm sm:p-6">
      <p className="flex items-center gap-2 text-lg font-semibold">
        <MousePointerClick className="size-5 text-brand-strong" aria-hidden="true" />
        {scene.toolName}
      </p>
      {scene.shortcuts.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Keyboard className="size-4 text-muted-foreground" aria-hidden="true" />
          {scene.shortcuts.map((s) => (
            <span key={s.os ?? "both"} className="inline-flex items-center gap-1.5">
              {s.os && <span className="text-xs text-muted-foreground">{s.os}</span>}
              <Kbd keys={s.keys} />
            </span>
          ))}
        </div>
      )}
      {scene.menu && (
        <p
          className="flex flex-wrap items-center gap-1"
          aria-label={`Menu: ${scene.menu.join(", then ")}`}
        >
          {scene.menu.map((m, i) => (
            <span key={i} className="inline-flex items-center gap-1" aria-hidden="true">
              {i > 0 && <ChevronRight className="size-3.5 text-muted-foreground" />}
              <span className="rounded-md border bg-card px-2 py-0.5 text-xs font-medium">{m}</span>
            </span>
          ))}
        </p>
      )}
      <p className="flex gap-2 text-muted-foreground">
        <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>{scene.location}</span>
      </p>
      {scene.nestedUnder && (
        <p className="flex gap-2 text-muted-foreground">
          <Layers className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            Hidden under the{" "}
            <span className="font-medium text-foreground">{scene.nestedUnder}</span> in the toolbar.
          </span>
        </p>
      )}
      {scene.tip && (
        <p className="flex flex-wrap items-center gap-2 rounded-lg bg-accent/60 px-3 py-2 text-accent-foreground">
          <Kbd keys={scene.tip.keys} />
          <span>{scene.tip.text}</span>
        </p>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CircleHelp,
  Clock,
  Gauge,
  Layers,
  Palette,
  Shapes,
  Sparkles,
  Type,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  confidenceLevel,
  type AnalysisComponent,
  type DesignAnalysis,
} from "@/lib/analysis/schema";
import { cn } from "@/lib/utils";

const DESIGN_TYPE_LABEL: Record<DesignAnalysis["designType"], string> = {
  logo: "Logo",
  icon: "Icon",
  illustration: "Illustration",
  pattern: "Pattern",
  typography: "Lettering",
  poster: "Poster",
  badge: "Badge",
  character: "Character",
  social_graphic: "Social graphic",
  packaging: "Packaging",
  other: "Design",
};

const GEOMETRY_LABEL: Record<AnalysisComponent["geometry"], string> = {
  rectangle: "Rectangle",
  rounded_rectangle: "Rounded rectangle",
  ellipse: "Circle / ellipse",
  polygon: "Polygon",
  star: "Star",
  line: "Line",
  freeform_curve: "Curved path",
  freeform_angular: "Angular path",
  compound: "Combined shape",
  text: "Text",
  mixed: "Mixed",
};

const CONFIDENCE_BADGE = {
  high: { label: "Confident", variant: "success" },
  medium: { label: "Fairly sure", variant: "info" },
  low: { label: "Unsure", variant: "warning" },
} as const;

export function ConfidenceBadge({ value }: { value: number }) {
  const c = CONFIDENCE_BADGE[confidenceLevel(value)];
  return (
    <Badge variant={c.variant} title={`Confidence ${Math.round(value * 100)}%`}>
      {c.label}
    </Badge>
  );
}

function Swatch({ hex, className }: { hex: string | null; className?: string }) {
  if (!hex) return null;
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-4 shrink-0 rounded border", className)}
      style={{ backgroundColor: hex }}
    />
  );
}

function Section({
  id,
  icon: Icon,
  title,
  children,
}: {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="grid gap-3">
      <h3 id={id} className="flex items-center gap-2 text-lg font-semibold">
        <Icon className="size-5 text-brand-strong" aria-hidden="true" />
        {title}
      </h3>
      {children}
    </section>
  );
}

export function AnalysisResult({
  result,
  imageUrl,
}: {
  result: DesignAnalysis;
  imageUrl: string | null;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const components = [...result.components].sort((a, b) => a.layer - b.layer);
  const { suitability } = result;

  return (
    <div className="grid gap-10">
      <header className="grid gap-4">
        <p className="text-lg leading-relaxed">{result.summary}</p>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { icon: Shapes, label: "Type", value: DESIGN_TYPE_LABEL[result.designType] },
            {
              icon: Gauge,
              label: "Difficulty",
              value: result.difficulty.level[0]!.toUpperCase() + result.difficulty.level.slice(1),
            },
            {
              icon: Clock,
              label: "Estimated time",
              value: `About ${result.difficulty.estimatedMinutes} min`,
            },
            { icon: Layers, label: "Parts", value: String(result.components.length) },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border bg-card p-3">
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <s.icon className="size-3.5" aria-hidden="true" /> {s.label}
              </dt>
              <dd className="mt-1 font-semibold">{s.value}</dd>
            </div>
          ))}
        </dl>
        {suitability.verdict !== "good" && (
          <Alert variant={suitability.verdict === "unsuitable" ? "destructive" : "warning"}>
            <AlertTriangle />
            <AlertTitle>
              {suitability.verdict === "unsuitable"
                ? "This may not be a good design to recreate"
                : "This one is a challenge"}
            </AlertTitle>
            <AlertDescription>
              <ul className="list-disc pl-4">
                {suitability.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}
      </header>

      <Section id="parts" icon={Layers} title="Parts we found">
        <p className="text-sm text-muted-foreground">
          Listed from the back to the front. Select a part to see where it is.
        </p>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {imageUrl && (
            <div className="lg:sticky lg:top-24 lg:self-start">
              <div
                className="bg-artboard relative overflow-hidden rounded-2xl border"
                style={{ aspectRatio: `${result.image.width} / ${result.image.height}` }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
                <img
                  src={imageUrl}
                  alt="Your main reference"
                  className="absolute inset-0 size-full object-contain"
                />
                {components.map((c) => (
                  <span
                    key={c.id}
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute rounded-sm border-2 transition-opacity",
                      selected === c.id
                        ? "border-brand bg-brand/15 opacity-100"
                        : "border-brand/60 opacity-0",
                    )}
                    style={{
                      left: `${c.box.x * 100}%`,
                      top: `${c.box.y * 100}%`,
                      width: `${c.box.width * 100}%`,
                      height: `${c.box.height * 100}%`,
                    }}
                  />
                ))}
              </div>
            </div>
          )}
          <ol className="grid content-start gap-2">
            {components.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  aria-pressed={selected === c.id}
                  onClick={() => setSelected((s) => (s === c.id ? null : c.id))}
                  onMouseEnter={() => setSelected(c.id)}
                  className={cn(
                    "grid w-full gap-1.5 rounded-xl border bg-card p-4 text-left transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                    selected === c.id ? "border-brand" : "hover:bg-muted/50",
                  )}
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <Swatch hex={c.fillHex ?? c.strokeHex} />
                    <span className="font-medium">{c.name}</span>
                    {c.count > 1 && <Badge variant="secondary">×{c.count}</Badge>}
                    <span className="ml-auto">
                      <ConfidenceBadge value={c.confidence} />
                    </span>
                  </span>
                  <span className="text-sm text-muted-foreground">{c.description}</span>
                  <span className="text-xs text-muted-foreground">
                    {GEOMETRY_LABEL[c.geometry]}
                    {c.symmetry !== "none" &&
                      ` · ${c.symmetry === "radial" ? "radial symmetry" : "mirrored"}`}
                    {c.effects.length > 0 && ` · ${c.effects.join(", ")}`}
                  </span>
                  {c.uncertainty && (
                    <span className="flex gap-1.5 text-xs text-warning">
                      <CircleHelp className="mt-px size-3.5 shrink-0" aria-hidden="true" />
                      {c.uncertainty}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      <Section id="colours" icon={Palette} title="Colours">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {result.palette.map((c) => (
            <li key={c.hex} className="flex items-center gap-3 rounded-xl border bg-card p-3">
              <Swatch hex={c.hex} className="size-10 rounded-lg" />
              <div className="min-w-0">
                <p className="font-medium">
                  {c.name} <span className="font-mono text-xs text-muted-foreground">{c.hex}</span>
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  <span className="capitalize">{c.role}</span> · {c.usage}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      {result.typography.length > 0 && (
        <Section id="text" icon={Type} title="Text">
          <ul className="grid gap-3">
            {result.typography.map((t, i) => (
              <li key={`${t.text}-${i}`} className="grid gap-1 rounded-xl border bg-card p-4">
                <span className="flex flex-wrap items-center gap-2">
                  <Swatch hex={t.colourHex} />
                  <span className="font-medium">“{t.text}”</span>
                  <span className="ml-auto">
                    <ConfidenceBadge value={t.confidence} />
                  </span>
                </span>
                <span className="text-sm text-muted-foreground">{t.styleDescription}</span>
                {t.similarFonts.length > 0 && (
                  <span className="text-xs text-muted-foreground">
                    Similar fonts: {t.similarFonts.join(", ")} (the exact font can’t be confirmed
                    from an image)
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section id="style" icon={Sparkles} title="Style and layout">
        <div className="grid gap-3 text-sm">
          {result.style.keywords.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {result.style.keywords.map((k) => (
                <Badge key={k} variant="outline">
                  {k}
                </Badge>
              ))}
            </div>
          )}
          <p>{result.style.description}</p>
          <p className="text-muted-foreground">{result.layout.composition}</p>
          {result.difficulty.reasons.length > 0 && (
            <div>
              <p className="font-medium">Why it’s rated {result.difficulty.level}</p>
              <ul className="mt-1 list-disc pl-5 text-muted-foreground">
                {result.difficulty.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          )}
          {result.skillsPractised.length > 0 && (
            <div>
              <p className="font-medium">Skills you’ll practise</p>
              <ul className="mt-1 list-disc pl-5 text-muted-foreground">
                {result.skillsPractised.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Section>

      {result.uncertainties.length > 0 && (
        <Section id="unsure" icon={CircleHelp} title="What the AI wasn’t sure about">
          <ul className="grid list-disc gap-1 pl-5 text-sm text-muted-foreground">
            {result.uncertainties.map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            Overall confidence: {Math.round(result.overallConfidence * 100)}%. AI can make mistakes
            — you’ll be able to correct anything before your tutorial is built.
          </p>
        </Section>
      )}
    </div>
  );
}

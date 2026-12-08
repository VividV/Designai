import Link from "next/link";
import {
  AlertTriangle,
  CircleHelp,
  Clock,
  Gauge,
  Layers,
  ListChecks,
  Lightbulb,
  Square,
  Wrench,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import type { DesignAnalysis } from "@/lib/analysis/schema";
import { operationCount, type ConstructionPlan } from "@/lib/planning/schema";
import type { ToolInfo } from "@/lib/planning/tool-info";

export function ToolChip({ slug, tools }: { slug: string; tools: Record<string, ToolInfo> }) {
  const tool = tools[slug];
  if (!tool) return <Badge variant="outline">{slug}</Badge>;
  return (
    <Link
      href={tool.href}
      className="inline-flex items-center gap-1.5 rounded-md border bg-card px-2 py-0.5 text-xs font-medium hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <Wrench className="size-3 text-brand-strong" aria-hidden="true" />
      {tool.name}
      {tool.shortcut && (
        <span className="font-mono text-[11px] text-muted-foreground">{tool.shortcut}</span>
      )}
      {tool.availability === "check" && (
        <span className="text-warning" title="Check this is in your version of Illustrator">
          · check version
        </span>
      )}
    </Link>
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
      <h2 id={id} className="flex items-center gap-2 text-lg font-semibold">
        <Icon className="size-5 text-brand-strong" aria-hidden="true" />
        {title}
      </h2>
      {children}
    </section>
  );
}

const capitalise = (s: string) => s[0]!.toUpperCase() + s.slice(1);

export function PlanResult({
  plan,
  tools,
  partNames,
}: {
  plan: ConstructionPlan;
  tools: Record<string, ToolInfo>;
  /** Analysis part names by id, to label what each step builds. */
  partNames: Record<string, string>;
}) {
  const steps = operationCount(plan);
  const names = (ids: string[]) =>
    ids
      .map((id) => partNames[id])
      .filter(Boolean)
      .join(", ");

  return (
    <div className="grid gap-10">
      <header className="grid gap-4">
        <p className="text-lg leading-relaxed">{plan.summary}</p>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { icon: ListChecks, label: "Steps", value: `${steps} in ${plan.stages.length} stages` },
            { icon: Wrench, label: "Tools", value: String(plan.toolsUsed.length) },
            { icon: Clock, label: "Estimated time", value: `About ${plan.estimatedMinutes} min` },
            { icon: Gauge, label: "Difficulty", value: capitalise(plan.difficulty) },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border bg-card p-3">
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <s.icon className="size-3.5" aria-hidden="true" /> {s.label}
              </dt>
              <dd className="mt-1 font-semibold">{s.value}</dd>
            </div>
          ))}
        </dl>
        {plan.warnings.length > 0 && (
          <Alert variant="warning">
            <AlertTriangle />
            <AlertTitle>Worth knowing</AlertTitle>
            <AlertDescription>
              <ul className="list-disc pl-4">
                {plan.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}
      </header>

      <Section id="plan-tools" icon={Wrench} title="Tools you’ll use">
        <div className="flex flex-wrap gap-2">
          {plan.toolsUsed.map((slug) => (
            <ToolChip key={slug} slug={slug} tools={tools} />
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Select a tool to learn where to find it and how it works.
        </p>
      </Section>

      <Section id="plan-stages" icon={ListChecks} title="How you’ll build it">
        <p className="text-sm text-muted-foreground">
          <Square className="mr-1 inline size-3.5 align-[-2px]" aria-hidden="true" />
          Artboard: {plan.artboard.width} × {plan.artboard.height} px,{" "}
          {plan.artboard.colourMode.toUpperCase()}. {plan.artboard.note}
        </p>
        <ol className="grid gap-4">
          {plan.stages.map((stage, si) => (
            <li key={stage.id} className="rounded-2xl border bg-card p-5">
              <div className="flex items-start gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
                  {si + 1}
                </span>
                <div className="space-y-1">
                  <h3 className="font-semibold">{stage.title}</h3>
                  <p className="text-sm text-muted-foreground">{stage.goal}</p>
                </div>
              </div>
              <ol className="mt-4 grid gap-3 border-l pl-5 sm:ml-3.5">
                {stage.operations.map((op) => (
                  <li key={op.id} className="grid gap-1.5">
                    <p className="text-sm">{op.action}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <ToolChip slug={op.toolSlug} tools={tools} />
                      {op.alternativeToolSlug && (
                        <span className="inline-flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                          or <ToolChip slug={op.alternativeToolSlug} tools={tools} />
                        </span>
                      )}
                      {op.componentIds.length > 0 && (
                        <span className="text-xs text-muted-foreground">
                          Builds: {names(op.componentIds)}
                        </span>
                      )}
                    </div>
                    {op.detail && <p className="text-xs text-muted-foreground">{op.detail}</p>}
                    {op.why && <p className="text-xs text-muted-foreground italic">{op.why}</p>}
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ol>
        {plan.orderRationale && (
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Why this order: </span>
            {plan.orderRationale}
          </p>
        )}
      </Section>

      {plan.layers.length > 0 && (
        <Section id="plan-layers" icon={Layers} title="Suggested layers">
          <ul className="grid gap-2 sm:grid-cols-2">
            {plan.layers.map((l) => (
              <li key={l.name} className="rounded-xl border bg-card p-3 text-sm">
                <p className="font-medium">{l.name}</p>
                <p className="text-muted-foreground">{l.purpose}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {(plan.watchOuts.length > 0 || plan.skillsPractised.length > 0) && (
        <Section id="plan-tips" icon={Lightbulb} title="Tips">
          <div className="grid gap-4 text-sm sm:grid-cols-2">
            {plan.watchOuts.length > 0 && (
              <div>
                <p className="font-medium">Watch out for</p>
                <ul className="mt-1 list-disc pl-5 text-muted-foreground">
                  {plan.watchOuts.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
            {plan.skillsPractised.length > 0 && (
              <div>
                <p className="font-medium">Skills you’ll practise</p>
                <ul className="mt-1 list-disc pl-5 text-muted-foreground">
                  {plan.skillsPractised.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Section>
      )}

      {plan.uncertainties.length > 0 && (
        <Section id="plan-unsure" icon={CircleHelp} title="What the AI wasn’t sure about">
          <ul className="grid list-disc gap-1 pl-5 text-sm text-muted-foreground">
            {plan.uncertainties.map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}

/** Part names by id, for labelling plan steps. */
export const partNamesOf = (analysis: DesignAnalysis | null) =>
  Object.fromEntries((analysis?.components ?? []).map((c) => [c.id, c.name]));

import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Gauge,
  Lightbulb,
  ListChecks,
  MapPin,
  Rocket,
  SlidersHorizontal,
  TriangleAlert,
  Wrench,
} from "lucide-react";

import { ToolChip } from "@/components/plan/plan-result";
import { DiagramViewer } from "@/components/visuals/diagram-viewer";
import type { ToolInfo } from "@/lib/planning/tool-info";
import type { TutorialOverview, TutorialStep } from "@/lib/tutorials/schema";

const capitalise = (s: string) => s[0]!.toUpperCase() + s.slice(1);

function List({ items, className }: { items: string[]; className?: string }) {
  return (
    <ul className={`grid list-disc gap-1 pl-5 ${className ?? ""}`}>
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

function Block({
  icon: Icon,
  title,
  tone = "default",
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  tone?: "default" | "success" | "warning";
  children: React.ReactNode;
}) {
  const iconTone =
    tone === "success" ? "text-success" : tone === "warning" ? "text-warning" : "text-brand-strong";
  return (
    <div className="grid gap-1.5">
      <p className="flex items-center gap-1.5 text-sm font-medium">
        <Icon className={`size-4 ${iconTone}`} aria-hidden="true" />
        {title}
      </p>
      <div className="text-sm text-muted-foreground">{children}</div>
    </div>
  );
}

/** One tutorial step, read-only. Tool shortcuts and locations come from the knowledge base. */
export function TutorialStepCard({
  step,
  tools,
  partNames,
}: {
  step: TutorialStep;
  tools: Record<string, ToolInfo>;
  partNames: Record<string, string>;
}) {
  const { content } = step;
  const main = tools[step.toolSlug];
  // The diagram's first picture shows where to find the tool; don't repeat it.
  const hasToolFrame = !!step.visual?.frames.some((f) => f.scene.type === "tool");
  const parts = content.componentIds.map((id) => partNames[id]).filter(Boolean);
  return (
    <li
      id={`step-${step.stepNumber}`}
      className="scroll-mt-24 rounded-2xl border bg-card p-5 sm:p-6"
      aria-labelledby={`step-${step.stepNumber}-title`}
    >
      <div className="flex items-start gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
          {step.stepNumber}
        </span>
        <div className="min-w-0 space-y-1">
          <h3 id={`step-${step.stepNumber}-title`} className="font-semibold text-balance">
            {step.title}
          </h3>
          <p className="text-sm text-muted-foreground">{step.objective}</p>
          <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
            <span>
              <Clock className="mr-1 inline size-3 align-[-1px]" aria-hidden="true" />
              About {content.estimatedMinutes} min
            </span>
            {parts.length > 0 && <span>Builds: {parts.join(", ")}</span>}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-5 sm:pl-11">
        <div className="grid gap-2 rounded-xl bg-muted/60 p-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-medium">Tool:</span>
            <ToolChip slug={step.toolSlug} tools={tools} />
          </div>
          {main && !hasToolFrame && (
            <p className="flex gap-1.5 text-xs text-muted-foreground">
              <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span>{main.location}</span>
            </p>
          )}
        </div>

        {step.visual && <DiagramViewer visual={step.visual} title={step.title} />}

        <ol className="grid list-decimal gap-2 pl-5 text-sm marker:font-semibold marker:text-muted-foreground">
          {content.instructions.map((ins, i) => (
            <li key={i} className="pl-1">
              <span>{ins.text}</span>
              {ins.toolSlug && ins.toolSlug !== step.toolSlug && (
                <span className="ml-2 inline-block align-middle">
                  <ToolChip slug={ins.toolSlug} tools={tools} />
                </span>
              )}
            </li>
          ))}
        </ol>

        {content.settings.length > 0 && (
          <Block icon={SlidersHorizontal} title="Settings">
            <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[auto_1fr]">
              {content.settings.map((s, i) => (
                <div key={i} className="contents">
                  <dt className="font-medium text-foreground">{s.label}</dt>
                  <dd className="font-mono text-xs leading-5 break-words">{s.value}</dd>
                </div>
              ))}
            </dl>
          </Block>
        )}

        {content.tips.length > 0 && (
          <Block icon={Lightbulb} title="Tips">
            <List items={content.tips} />
          </Block>
        )}

        {content.commonMistakes.length > 0 && (
          <Block icon={TriangleAlert} title="Common mistakes" tone="warning">
            <ul className="grid gap-2">
              {content.commonMistakes.map((m, i) => (
                <li key={i}>
                  <span className="text-foreground">{m.mistake}</span> — {m.fix}
                </li>
              ))}
            </ul>
          </Block>
        )}

        {content.troubleshooting.length > 0 && (
          <Block icon={Wrench} title="If something goes wrong">
            <ul className="grid gap-2">
              {content.troubleshooting.map((t, i) => (
                <li key={i}>
                  <span className="text-foreground">{t.problem}</span> — {t.solution}
                </li>
              ))}
            </ul>
          </Block>
        )}

        <Block icon={CheckCircle2} title="You’re done when" tone="success">
          <List items={content.successCriteria} />
        </Block>
      </div>
    </li>
  );
}

/** The whole tutorial: overview, then every step. The guided workspace comes later. */
export function TutorialView({
  title,
  summary,
  difficulty,
  estimatedMinutes,
  overview,
  steps,
  tools,
  partNames,
}: {
  title: string;
  summary: string;
  difficulty: string;
  estimatedMinutes: number;
  overview: TutorialOverview;
  steps: TutorialStep[];
  tools: Record<string, ToolInfo>;
  partNames: Record<string, string>;
}) {
  return (
    <div className="grid gap-10">
      <header className="grid gap-4">
        <h2 className="text-2xl font-semibold text-balance">{title}</h2>
        <p className="text-lg leading-relaxed">{summary}</p>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { icon: ListChecks, label: "Steps", value: String(steps.length) },
            { icon: Wrench, label: "Tools", value: String(overview.toolsUsed.length) },
            { icon: Clock, label: "Estimated time", value: `About ${estimatedMinutes} min` },
            { icon: Gauge, label: "Difficulty", value: capitalise(difficulty) },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border bg-card p-3">
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <s.icon className="size-3.5" aria-hidden="true" /> {s.label}
              </dt>
              <dd className="mt-1 font-semibold">{s.value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <section
        aria-labelledby="tutorial-start"
        className="grid gap-4 rounded-2xl border bg-card p-5"
      >
        <h2 id="tutorial-start" className="flex items-center gap-2 text-lg font-semibold">
          <ClipboardList className="size-5 text-brand-strong" aria-hidden="true" />
          Before you start
        </h2>
        <p className="text-sm text-muted-foreground">
          Artboard: {overview.artboard.width} × {overview.artboard.height} px,{" "}
          {overview.artboard.colourMode.toUpperCase()}.
        </p>
        {overview.beforeYouStart.length > 0 && (
          <List items={overview.beforeYouStart} className="text-sm" />
        )}
        <div className="flex flex-wrap gap-2">
          {overview.toolsUsed.map((slug) => (
            <ToolChip key={slug} slug={slug} tools={tools} />
          ))}
        </div>
      </section>

      <section aria-labelledby="tutorial-steps" className="grid gap-4">
        <h2 id="tutorial-steps" className="flex items-center gap-2 text-lg font-semibold">
          <ListChecks className="size-5 text-brand-strong" aria-hidden="true" />
          Steps
        </h2>
        <ol className="grid gap-4">
          {steps.map((step) => (
            <TutorialStepCard
              key={step.stepNumber}
              step={step}
              tools={tools}
              partNames={partNames}
            />
          ))}
        </ol>
      </section>

      <section aria-labelledby="tutorial-finish" className="grid gap-4 sm:grid-cols-2">
        <h2 id="tutorial-finish" className="sr-only">
          Finishing up
        </h2>
        {overview.finishingChecklist.length > 0 && (
          <div className="rounded-2xl border bg-card p-5">
            <Block icon={CheckCircle2} title="Finishing checklist" tone="success">
              <List items={overview.finishingChecklist} />
            </Block>
          </div>
        )}
        <div className="rounded-2xl border bg-card p-5">
          <Block icon={Rocket} title="Next challenge">
            <p>{overview.nextChallenge}</p>
          </Block>
          {overview.skillsPractised.length > 0 && (
            <div className="mt-4">
              <Block icon={Lightbulb} title="Skills you practised">
                <List items={overview.skillsPractised} />
              </Block>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

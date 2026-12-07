import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  History,
  Lightbulb,
  MapPin,
  Sparkles,
} from "lucide-react";

import { Container } from "@/components/layout/container";
import { OS_LABEL, Shortcut } from "@/components/library/shortcut";
import { ToolIcon } from "@/components/library/tool-icon";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Kbd } from "@/components/ui/kbd";
import { requireOnboardedUser } from "@/lib/auth/session";
import { getTool, relatedTools, toolForLearner, type LearnerOS } from "@/lib/illustrator/knowledge";
import { RAW_TOOLS } from "@/lib/illustrator/tools";
import { CATEGORY_LABELS, type IllustratorTool } from "@/lib/illustrator/schema";
import { illustratorVersionLabel } from "@/lib/illustrator/versions";
import { routes } from "@/lib/routes";

export function generateStaticParams() {
  return RAW_TOOLS.map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/library/[slug]">): Promise<Metadata> {
  const tool = getTool((await params).slug);
  return tool ? { title: tool.name, description: tool.purpose } : { title: "Not found" };
}

const KIND_LABEL = {
  tool: "Tool",
  panel: "Panel",
  command: "Menu command",
  effect: "Effect",
} as const;

/** Shortcut and version guidance for this learner (reads their profile). */
async function ForYou({ tool }: { tool: IllustratorTool }) {
  const { profile } = await requireOnboardedUser(routes.libraryTool(tool.slug));
  const view = toolForLearner(tool, {
    os: profile.operating_system,
    version: profile.illustrator_version,
  });
  return (
    <ForYouCard
      tool={tool}
      os={view.os}
      versionNotes={view.versionNotes}
      availability={view.availability}
      version={profile.illustrator_version}
    />
  );
}

function ForYouCard({
  tool,
  os,
  versionNotes,
  availability,
  version,
}: {
  tool: IllustratorTool;
  os: LearnerOS | null;
  versionNotes: string[];
  availability: ReturnType<typeof toolForLearner>["availability"] | null;
  version: string | null;
}) {
  const systems: LearnerOS[] = os ? [os] : ["windows", "macos"];
  const keysFor = (o: LearnerOS) => (o === "macos" ? tool.shortcut.mac : tool.shortcut.windows);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Shortcut{os ? ` on ${OS_LABEL[os]}` : "s"}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 text-sm">
        <div className="grid gap-2">
          {systems.map((o) => (
            <Shortcut key={o} keys={keysFor(o)} os={o} showOs={!os} />
          ))}
        </div>
        {tool.keyTips.length > 0 && (
          <ul className="grid gap-3 border-t pt-4">
            {tool.keyTips.map((tip) => (
              <li key={tip.description} className="grid gap-1.5">
                <span className="flex flex-wrap gap-2">
                  {systems.map((o) => (
                    <Kbd key={o} keys={o === "macos" ? tip.keys.mac : tip.keys.windows} />
                  ))}
                </span>
                <span className="text-muted-foreground">{tip.description}</span>
              </li>
            ))}
          </ul>
        )}
        {availability === "unavailable" && (
          <Alert variant="warning">
            <AlertTriangle />
            <AlertTitle>Not in your version</AlertTitle>
            <AlertDescription>
              This first appeared in Illustrator {tool.since}. You told us you use{" "}
              {illustratorVersionLabel(version)}.
            </AlertDescription>
          </Alert>
        )}
        {availability === "check" && tool.since && (
          <p className="flex gap-2 text-muted-foreground">
            <History aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            Needs Illustrator {tool.since} or later.
          </p>
        )}
        {versionNotes.length > 0 && (
          <ul className="grid gap-2 border-t pt-4">
            {versionNotes.map((note) => (
              <li key={note} className="flex gap-2 text-muted-foreground">
                <History aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {note}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function RelatedCard({ related }: { related: IllustratorTool[] }) {
  if (related.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Related</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-1">
          {related.map((r) => (
            <li key={r.slug}>
              <Link
                href={routes.libraryTool(r.slug)}
                className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <ToolIcon name={r.icon} className="size-4 text-muted-foreground" />
                {r.name}
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function PracticeCard() {
  return (
    <Card className="bg-artboard">
      <CardContent className="grid gap-3 text-sm">
        <p className="font-medium">Learn it on a real design</p>
        <p className="text-muted-foreground">
          Upload a design you love and get a step-by-step tutorial that uses tools like this one.
        </p>
        <Button asChild size="sm">
          <Link href={routes.projectNew}>Start a project</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

export default async function ToolPage({ params }: PageProps<"/library/[slug]">) {
  const tool = getTool((await params).slug);
  if (!tool) notFound();
  const parent = tool.location.nestedUnder ? getTool(tool.location.nestedUnder) : null;
  const related = relatedTools(tool);

  return (
    <Container className="py-10 sm:py-14">
      <Button asChild variant="ghost" size="sm" className="mb-6 -ml-3">
        <Link href={routes.library}>
          <ArrowLeft /> Library
        </Link>
      </Button>

      <header className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-start">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <ToolIcon name={tool.icon} className="size-7" />
        </span>
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{KIND_LABEL[tool.kind]}</Badge>
            <Badge variant="outline">{CATEGORY_LABELS[tool.category]}</Badge>
            {tool.difficulty === "intermediate" && <Badge variant="info">Intermediate</Badge>}
          </div>
          <h1 className="text-3xl font-semibold sm:text-4xl">{tool.name}</h1>
          <p className="max-w-2xl text-lg text-muted-foreground">{tool.purpose}</p>
        </div>
      </header>

      <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
        <div className="grid min-w-0 gap-10">
          <section aria-labelledby="where" className="grid gap-3">
            <h2 id="where" className="flex items-center gap-2 text-xl font-semibold">
              <MapPin aria-hidden="true" className="size-5 text-brand-strong" /> Where to find it
            </h2>
            <p>{tool.location.description}</p>
            {tool.location.menu && (
              <p
                className="flex flex-wrap items-center gap-1 text-sm"
                aria-label={`Menu: ${tool.location.menu.join(", then ")}`}
              >
                {tool.location.menu.map((item, i) => (
                  <span key={item} className="inline-flex items-center gap-1">
                    {i > 0 && (
                      <ChevronRight aria-hidden="true" className="size-3.5 text-muted-foreground" />
                    )}
                    <span className="rounded-md bg-muted px-2 py-0.5 font-medium">{item}</span>
                  </span>
                ))}
              </p>
            )}
            {parent && (
              <p className="text-sm text-muted-foreground">
                Grouped under the{" "}
                <Link
                  href={routes.libraryTool(parent.slug)}
                  className="font-medium text-foreground underline underline-offset-4"
                >
                  {parent.name}
                </Link>
                .
              </p>
            )}
          </section>

          <section aria-labelledby="what" className="grid gap-3">
            <h2 id="what" className="text-xl font-semibold">
              What it does
            </h2>
            <p className="leading-relaxed">{tool.explanation}</p>
          </section>

          <section aria-labelledby="how" className="grid gap-4">
            <h2 id="how" className="text-xl font-semibold">
              How to use it
            </h2>
            <ol className="grid gap-3">
              {tool.steps.map((step, i) => (
                <li key={step} className="flex gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </section>

          {tool.settings.length > 0 && (
            <section aria-labelledby="settings" className="grid gap-3">
              <h2 id="settings" className="text-xl font-semibold">
                Settings worth knowing
              </h2>
              <dl className="grid gap-3 rounded-2xl border bg-card p-5">
                {tool.settings.map((s) => (
                  <div key={s.name} className="grid gap-0.5 sm:grid-cols-[12rem_1fr] sm:gap-4">
                    <dt className="font-medium">{s.name}</dt>
                    <dd className="text-muted-foreground">{s.description}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <section aria-labelledby="mistakes" className="grid gap-3">
            <h2 id="mistakes" className="flex items-center gap-2 text-xl font-semibold">
              <AlertTriangle aria-hidden="true" className="size-5 text-warning" /> Common mistakes
            </h2>
            <ul className="grid gap-3">
              {tool.commonMistakes.map((m) => (
                <li key={m.mistake} className="rounded-2xl border bg-card p-5">
                  <p className="font-medium">{m.mistake}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    <span className="font-medium text-success">Fix: </span>
                    {m.fix}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          {tool.tips.length > 0 && (
            <section aria-labelledby="tips" className="grid gap-3">
              <h2 id="tips" className="flex items-center gap-2 text-xl font-semibold">
                <Lightbulb aria-hidden="true" className="size-5 text-brand-strong" /> Tips
              </h2>
              <ul className="grid list-disc gap-2 pl-5">
                {tool.tips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="examples" className="grid gap-3">
            <h2 id="examples" className="flex items-center gap-2 text-xl font-semibold">
              <Sparkles aria-hidden="true" className="size-5 text-brand-strong" /> Where you’ll use
              it
            </h2>
            <ul className="grid list-disc gap-2 pl-5">
              {tool.examples.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="order-first grid content-start gap-6 lg:order-none">
          <Suspense
            fallback={
              <ForYouCard
                tool={tool}
                os={null}
                versionNotes={[]}
                availability={null}
                version={null}
              />
            }
          >
            <ForYou tool={tool} />
          </Suspense>

          <div className="hidden gap-6 lg:grid">
            <RelatedCard related={related} />
            <PracticeCard />
          </div>
        </aside>

        <div className="grid gap-6 lg:hidden">
          <RelatedCard related={related} />
          <PracticeCard />
        </div>
      </div>
    </Container>
  );
}

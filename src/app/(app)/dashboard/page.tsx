import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CircleCheck, Images, Laptop, PenTool, Plus, Sparkles } from "lucide-react";

import { Container } from "@/components/layout/container";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ProjectCard } from "@/components/projects/project-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { requireOnboardedUser } from "@/lib/auth/session";
import { illustratorVersionLabel } from "@/lib/illustrator/versions";
import { getDashboardSummary } from "@/lib/projects/queries";
import { routes } from "@/lib/routes";
import { OPERATING_SYSTEMS, SKILL_LEVELS } from "@/lib/validation/profile";

export const metadata: Metadata = { title: "Dashboard" };

async function Dashboard({
  searchParams,
}: {
  searchParams: PageProps<"/dashboard">["searchParams"];
}) {
  const [{ profile }, params] = await Promise.all([
    requireOnboardedUser(routes.dashboard),
    searchParams,
  ]);
  const summary = await getDashboardSummary();
  const firstName = profile.display_name?.split(/\s+/)[0];
  const skill = SKILL_LEVELS.find((s) => s.value === profile.skill_level)?.label;
  const os = OPERATING_SYSTEMS.find((o) => o.value === profile.operating_system)?.label;

  return (
    <div className="grid gap-8">
      {params.password === "updated" && (
        <Alert variant="success">
          <CircleCheck />
          <AlertDescription>Your password has been updated.</AlertDescription>
        </Alert>
      )}

      <div className="space-y-2">
        <h1 className="font-display text-4xl sm:text-5xl">
          {firstName ? `Welcome, ${firstName}` : "Welcome"}
        </h1>
        <p className="text-muted-foreground">Pick up where you left off, or start something new.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Projects" value={summary.counts.total} />
        <Stat label="In progress" value={summary.counts.inProgress} />
        <Stat label="Completed" value={summary.counts.completed} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <section aria-labelledby="recent-heading" className="grid content-start gap-4">
          <div className="flex items-center justify-between">
            <h2 id="recent-heading" className="text-lg font-semibold">
              Recent projects
            </h2>
            {summary.recent.length > 0 && (
              <Link
                href={routes.projects}
                className="text-sm font-medium underline-offset-4 hover:underline"
              >
                View all
              </Link>
            )}
          </div>
          {summary.recent.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {summary.recent.slice(0, 4).map((p) => (
                <ProjectCard key={p.id} project={p} />
              ))}
            </div>
          ) : (
            <Card className="bg-artboard">
              <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
                <span className="flex size-12 items-center justify-center rounded-2xl border bg-card shadow-soft">
                  <Images className="size-5 text-brand-strong" />
                </span>
                <div className="space-y-1.5">
                  <h3 className="font-semibold">Start your first project</h3>
                  <p className="max-w-sm text-sm text-muted-foreground">
                    Upload a design you admire — a logo, a flower, a pattern — and learn how to
                    recreate it step by step.
                  </p>
                </div>
                <Button asChild>
                  <Link href={routes.projectNew}>
                    <Plus /> New project
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </section>

        <Card>
          <CardHeader>
            <CardTitle>Your learning profile</CardTitle>
            <CardDescription>Used to tailor every tutorial.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 text-sm">
            <ProfileRow icon={Sparkles} label="Experience" value={skill ?? "Not set"} />
            <ProfileRow icon={Laptop} label="Computer" value={os ?? "Not set"} />
            <ProfileRow
              icon={PenTool}
              label="Illustrator"
              value={illustratorVersionLabel(profile.illustrator_version)}
            />
            <Link
              href={routes.settings}
              className="text-sm font-medium underline-offset-4 hover:underline"
            >
              Edit profile
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border bg-card px-5 py-4 shadow-soft">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function ProfileRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div>
        <p className="text-muted-foreground">{label}</p>
        <p className="font-medium">{value}</p>
      </div>
    </div>
  );
}

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <Container className="py-10 sm:py-14">
      <Suspense
        fallback={
          <div className="grid gap-8">
            <Skeleton className="h-16 w-72" />
            <Skeleton className="h-64 rounded-2xl" />
          </div>
        }
      >
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

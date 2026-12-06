import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CircleCheck, Images, Laptop, PenTool, Sparkles } from "lucide-react";

import { Container } from "@/components/layout/container";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { requireOnboardedUser } from "@/lib/auth/session";
import { illustratorVersionLabel } from "@/lib/illustrator/versions";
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
        <p className="text-muted-foreground">Here’s where your projects and progress will live.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card className="bg-artboard">
          <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl border bg-card shadow-soft">
              <Images className="size-5 text-brand-strong" />
            </span>
            <div className="space-y-1.5">
              <h2 className="font-semibold">No projects yet</h2>
              <p className="max-w-sm text-sm text-muted-foreground">
                Design uploads are being added in the next release. Once available, you’ll start a
                project here by uploading a design you’d like to recreate.
              </p>
            </div>
            <Badge variant="outline" className="bg-card">
              Coming next: upload & projects
            </Badge>
          </CardContent>
        </Card>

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

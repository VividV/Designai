import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";

import { Container } from "@/components/layout/container";
import { partNamesOf } from "@/components/plan/plan-result";
import { StatusBadge } from "@/components/projects/status-badge";
import { TutorialPanel } from "@/components/tutorial/tutorial-panel";
import { Skeleton } from "@/components/ui/skeleton";
import { requireOnboardedUser } from "@/lib/auth/session";
import { getPlanningService } from "@/lib/planning/supabase-repo";
import { toolInfoForLearner } from "@/lib/planning/tool-info";
import { getProject } from "@/lib/projects/queries";
import { routes } from "@/lib/routes";
import { getTutorialService } from "@/lib/tutorials/supabase-repo";

export const metadata: Metadata = { title: "Tutorial" };

async function TutorialContent({
  params,
}: {
  params: PageProps<"/projects/[projectId]/tutorial">["params"];
}) {
  const { projectId } = await params;
  const { user, profile } = await requireOnboardedUser(routes.projectTutorial(projectId));
  const data = await getProject(projectId);
  if (!data) notFound();
  const ids = { userId: user.id, projectId };
  const planning = getPlanningService();
  const [tutorial, plan, review] = await Promise.all([
    getTutorialService().getLatest(ids),
    planning.getLatestPlan(ids),
    planning.getReview(ids),
  ]);
  // Shortcuts and availability for the setup the tutorial was written for,
  // falling back to the learner's current profile.
  const tools = toolInfoForLearner({
    os: tutorial?.learner.os ?? profile.operating_system,
    illustratorVersion: tutorial?.learner.illustratorVersion ?? profile.illustrator_version,
  });

  return (
    <>
      <Link
        href={routes.project(projectId)}
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> {data.project.title}
      </Link>
      <div className="mb-8 space-y-2">
        <StatusBadge status={data.project.status} />
        <h1 className="text-3xl font-semibold">Tutorial</h1>
      </div>
      <TutorialPanel
        key={tutorial?.id ?? "none"}
        projectId={projectId}
        initial={tutorial}
        tools={tools}
        partNames={partNamesOf(review?.analysis ?? null)}
        canWrite={plan?.status === "succeeded" && !!plan.result && !plan.outdated}
      />
    </>
  );
}

export default function TutorialPage({ params }: PageProps<"/projects/[projectId]/tutorial">) {
  return (
    <Container className="max-w-4xl py-10 sm:py-14">
      <Suspense
        fallback={
          <div className="grid gap-6">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-64 rounded-2xl" />
          </div>
        }
      >
        <TutorialContent params={params} />
      </Suspense>
    </Container>
  );
}

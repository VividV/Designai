import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";

import { Container } from "@/components/layout/container";
import { PlanPanel } from "@/components/plan/plan-panel";
import { partNamesOf } from "@/components/plan/plan-result";
import { StatusBadge } from "@/components/projects/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { requireOnboardedUser } from "@/lib/auth/session";
import { getPlanningService } from "@/lib/planning/supabase-repo";
import { toolInfoForLearner } from "@/lib/planning/tool-info";
import { getProject } from "@/lib/projects/queries";
import { getTutorialService } from "@/lib/tutorials/supabase-repo";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Build plan" };

async function PlanContent({
  params,
}: {
  params: PageProps<"/projects/[projectId]/plan">["params"];
}) {
  const { projectId } = await params;
  const { user, profile } = await requireOnboardedUser(routes.projectPlan(projectId));
  const data = await getProject(projectId);
  if (!data) notFound();
  const service = getPlanningService();
  const [plan, review, tutorial] = await Promise.all([
    service.getLatestPlan({ userId: user.id, projectId }),
    service.getReview({ userId: user.id, projectId }),
    getTutorialService().getLatest({ userId: user.id, projectId }),
  ]);
  const tools = toolInfoForLearner({
    os: profile.operating_system,
    illustratorVersion: profile.illustrator_version,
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
        <h1 className="text-3xl font-semibold">Build plan</h1>
      </div>
      <PlanPanel
        key={plan?.id ?? "none"}
        projectId={projectId}
        initial={plan}
        tools={tools}
        partNames={partNamesOf(review?.analysis ?? null)}
        canPlan={review !== null && review.lock !== "outdated"}
        tutorial={tutorial && { planId: tutorial.planId, status: tutorial.status }}
      />
    </>
  );
}

export default function PlanPage({ params }: PageProps<"/projects/[projectId]/plan">) {
  return (
    <Container className="max-w-5xl py-10 sm:py-14">
      <Suspense
        fallback={
          <div className="grid gap-6">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-64 rounded-2xl" />
          </div>
        }
      >
        <PlanContent params={params} />
      </Suspense>
    </Container>
  );
}

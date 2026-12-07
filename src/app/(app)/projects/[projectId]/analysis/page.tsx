import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";

import { AnalysisPanel } from "@/components/analysis/analysis-panel";
import { Container } from "@/components/layout/container";
import { StatusBadge } from "@/components/projects/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getAnalysisService } from "@/lib/analysis/supabase-repo";
import { requireOnboardedUser } from "@/lib/auth/session";
import { getProject } from "@/lib/projects/queries";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Design analysis" };

async function AnalysisContent({
  params,
}: {
  params: PageProps<"/projects/[projectId]/analysis">["params"];
}) {
  const { projectId } = await params;
  const { user } = await requireOnboardedUser(routes.projectAnalysis(projectId));
  const data = await getProject(projectId);
  if (!data) notFound();
  const analysis = await getAnalysisService().getLatest({ userId: user.id, projectId });
  const primary = data.assets.find((a) => a.kind === "primary") ?? null;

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
        <h1 className="text-3xl font-semibold">Design analysis</h1>
      </div>
      <AnalysisPanel
        key={analysis?.id ?? "none"}
        projectId={projectId}
        initial={analysis}
        hasPrimary={primary !== null}
        imageUrl={primary?.workingUrl ?? null}
      />
    </>
  );
}

export default function AnalysisPage({ params }: PageProps<"/projects/[projectId]/analysis">) {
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
        <AnalysisContent params={params} />
      </Suspense>
    </Container>
  );
}

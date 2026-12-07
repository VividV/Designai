import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AlertCircle, ArrowLeft } from "lucide-react";

import { Container } from "@/components/layout/container";
import { StatusBadge } from "@/components/projects/status-badge";
import { ReviewEditor } from "@/components/review/review-editor";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { requireOnboardedUser } from "@/lib/auth/session";
import { getPlanningService } from "@/lib/planning/supabase-repo";
import { getProject } from "@/lib/projects/queries";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Check your analysis" };

async function ReviewContent({
  params,
}: {
  params: PageProps<"/projects/[projectId]/review">["params"];
}) {
  const { projectId } = await params;
  const { user } = await requireOnboardedUser(routes.projectReview(projectId));
  const data = await getProject(projectId);
  if (!data) notFound();
  const service = getPlanningService();
  const [review, plan] = await Promise.all([
    service.getReview({ userId: user.id, projectId }),
    service.getLatestPlan({ userId: user.id, projectId }),
  ]);
  const primary = data.assets.find((a) => a.kind === "primary") ?? null;

  return (
    <>
      <Link
        href={routes.projectAnalysis(projectId)}
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Design analysis
      </Link>
      <div className="mb-8 space-y-2">
        <StatusBadge status={data.project.status} />
        <h1 className="text-3xl font-semibold">Check your analysis</h1>
        <p className="text-muted-foreground">{data.project.title}</p>
      </div>
      {review ? (
        <ReviewEditor
          key={`${review.analysisId}:${review.editedAt ?? "original"}`}
          projectId={projectId}
          review={review}
          imageUrl={review.lock === "outdated" ? null : (primary?.workingUrl ?? null)}
          hasPlan={plan?.status === "succeeded" && !plan.outdated}
        />
      ) : (
        <Alert variant="info">
          <AlertCircle />
          <AlertTitle>Nothing to check yet</AlertTitle>
          <AlertDescription>
            <p>Analyse your design first, then come back to check it.</p>
            <Link href={routes.projectAnalysis(projectId)} className="font-medium underline">
              Go to analysis
            </Link>
          </AlertDescription>
        </Alert>
      )}
    </>
  );
}

export default function ReviewPage({ params }: PageProps<"/projects/[projectId]/review">) {
  return (
    <Container className="max-w-5xl py-10 sm:py-14">
      <Suspense
        fallback={
          <div className="grid gap-6">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-96 rounded-2xl" />
          </div>
        }
      >
        <ReviewContent params={params} />
      </Suspense>
    </Container>
  );
}

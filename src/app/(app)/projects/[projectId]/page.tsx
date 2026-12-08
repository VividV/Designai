import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, BookOpen, ClipboardList, Lightbulb, ScanSearch, Upload } from "lucide-react";

import { Container } from "@/components/layout/container";
import { AssetGallery } from "@/components/projects/asset-gallery";
import { EditDetailsDialog } from "@/components/projects/edit-details-dialog";
import { FavouriteButton, ProjectMenu } from "@/components/projects/project-actions";
import { ReferenceUploader } from "@/components/projects/reference-uploader";
import { StatusBadge } from "@/components/projects/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { requireOnboardedUser } from "@/lib/auth/session";
import { MAX_ASSETS_PER_PROJECT } from "@/lib/projects/asset-service";
import { getProject, listCollections } from "@/lib/projects/queries";
import { routes } from "@/lib/routes";
import { getTutorialService } from "@/lib/tutorials/supabase-repo";

export const metadata: Metadata = { title: "Project" };

async function ProjectContent({
  params,
}: {
  params: PageProps<"/projects/[projectId]">["params"];
}) {
  const { projectId } = await params;
  const { user } = await requireOnboardedUser(routes.project(projectId));
  const [data, collections] = await Promise.all([getProject(projectId), listCollections()]);
  if (!data) notFound();
  const tutorial = ["generating", "ready", "in_progress", "completed"].includes(data.project.status)
    ? await getTutorialService().getLatest({ userId: user.id, projectId })
    : null;
  const writingTutorial = tutorial?.status === "queued" || tutorial?.status === "running";
  const { project, assets } = data;
  const hasPrimary = assets.some((a) => a.kind === "primary");

  return (
    <>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={project.status} />
            {project.collection && (
              <span className="text-sm text-muted-foreground">{project.collection}</span>
            )}
            {project.archived_at && (
              <span className="text-sm text-muted-foreground">· Archived</span>
            )}
          </div>
          <h1 className="text-3xl font-semibold break-words">{project.title}</h1>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <EditDetailsDialog project={project} collections={collections} />
          <FavouriteButton id={project.id} title={project.title} favourite={project.is_favourite} />
          <ProjectMenu
            id={project.id}
            title={project.title}
            archived={project.archived_at !== null}
            afterDelete="projects"
          />
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.7fr_1fr]">
        <section aria-labelledby="refs-heading" className="grid gap-6">
          <h2 id="refs-heading" className="sr-only">
            Reference images
          </h2>
          <AssetGallery projectId={project.id} assets={assets} />
          <ReferenceUploader
            projectId={project.id}
            hasPrimary={hasPrimary}
            remainingSlots={MAX_ASSETS_PER_PROJECT - assets.length}
          />
        </section>

        <aside className="grid content-start gap-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Lightbulb className="size-4 text-brand-strong" /> What you want to recreate
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              {project.description ? (
                <p className="leading-relaxed whitespace-pre-line">{project.description}</p>
              ) : (
                <p className="text-muted-foreground">
                  No description yet. Use <strong>Edit details</strong> to say which parts of the
                  design matter most — it helps the analysis focus on them.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                {hasPrimary ? (
                  <ScanSearch className="size-4 text-brand-strong" />
                ) : (
                  <Upload className="size-4 text-brand-strong" />
                )}
                Next step
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              {!hasPrimary ? (
                <p>Upload the design you want to recreate. It will become your main reference.</p>
              ) : project.status === "analysing" ? (
                <>
                  <p>Your design is being analysed. This usually takes under two minutes.</p>
                  <Button asChild size="sm">
                    <Link href={routes.projectAnalysis(project.id)}>View progress</Link>
                  </Button>
                </>
              ) : project.status === "uploaded" || project.status === "draft" ? (
                <>
                  <p>
                    Your main reference is ready. Crop it to the part you want to learn first, then
                    let AI break it into shapes, colours and text.
                  </p>
                  <Button asChild size="sm">
                    <Link href={routes.projectAnalysis(project.id)}>
                      <ScanSearch /> Analyse design
                    </Link>
                  </Button>
                </>
              ) : project.status === "analysed" ? (
                <>
                  <p>
                    Your design has been analysed. Check what was found, fix anything that’s wrong,
                    and we’ll plan how to build it.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm">
                      <Link href={routes.projectReview(project.id)}>Check and confirm</Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                      <Link href={routes.projectAnalysis(project.id)}>View analysis</Link>
                    </Button>
                  </div>
                </>
              ) : project.status === "generating" ? (
                <>
                  <p>
                    {writingTutorial
                      ? "Your tutorial is being written. This usually takes two or three minutes."
                      : "Your build plan is being made. This usually takes a minute or two."}
                  </p>
                  <Button asChild size="sm">
                    <Link
                      href={
                        writingTutorial
                          ? routes.projectTutorial(project.id)
                          : routes.projectPlan(project.id)
                      }
                    >
                      View progress
                    </Link>
                  </Button>
                </>
              ) : tutorial?.status === "succeeded" ? (
                <>
                  <p>
                    {tutorial.outdated
                      ? "Your build plan has changed since your tutorial was written. Write a new one from the plan."
                      : "Your tutorial is ready. Open Illustrator and follow it step by step."}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm">
                      <Link href={routes.projectTutorial(project.id)}>
                        <BookOpen /> Open tutorial
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                      <Link href={routes.projectPlan(project.id)}>View build plan</Link>
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <p>
                    Your build plan is ready: the tools you’ll use and the order to build in. Check
                    it, then we’ll write your tutorial.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm">
                      <Link href={routes.projectPlan(project.id)}>
                        <ClipboardList /> View build plan
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                      <Link href={routes.projectReview(project.id)}>Edit analysis</Link>
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </>
  );
}

export default function ProjectPage({ params }: PageProps<"/projects/[projectId]">) {
  return (
    <Container className="py-10 sm:py-14">
      <Link
        href={routes.projects}
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> My projects
      </Link>
      <Suspense
        fallback={
          <div className="grid gap-8">
            <Skeleton className="h-12 w-80" />
            <Skeleton className="aspect-[4/3] max-w-3xl rounded-2xl" />
          </div>
        }
      >
        <ProjectContent params={params} />
      </Suspense>
    </Container>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";

import { createProjectAction } from "@/app/actions/projects";
import { Container } from "@/components/layout/container";
import { ProjectDetailsForm } from "@/components/projects/project-details-form";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { requireOnboardedUser } from "@/lib/auth/session";
import { listCollections } from "@/lib/projects/queries";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "New project" };

async function NewProjectForm() {
  await requireOnboardedUser(routes.projectNew);
  const collections = await listCollections();
  return (
    <ProjectDetailsForm
      action={createProjectAction}
      collections={collections}
      submitLabel="Continue to upload"
    />
  );
}

export default function NewProjectPage() {
  return (
    <Container className="max-w-2xl py-10 sm:py-14">
      <Link
        href={routes.projects}
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> My projects
      </Link>
      <div className="mb-8 space-y-2">
        <h1 className="font-display text-4xl sm:text-5xl">Start a new project</h1>
        <p className="text-muted-foreground">
          Name your project and tell us what you’d like to learn to make. Next, you’ll upload the
          design.
        </p>
      </div>
      <Card>
        <CardContent>
          <Suspense fallback={<Skeleton className="h-80" />}>
            <NewProjectForm />
          </Suspense>
        </CardContent>
      </Card>
    </Container>
  );
}

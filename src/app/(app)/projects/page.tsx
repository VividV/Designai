import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FolderOpen, Plus, SearchX } from "lucide-react";

import { Container } from "@/components/layout/container";
import { ProjectCard } from "@/components/projects/project-card";
import { ProjectsToolbar } from "@/components/projects/projects-toolbar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireOnboardedUser } from "@/lib/auth/session";
import { listCollections, listProjects } from "@/lib/projects/queries";
import {
  parseProjectListParams,
  type ProjectFilter,
  type ProjectListParams,
} from "@/lib/projects/search";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "My projects" };

const FILTER_LABELS: Record<ProjectFilter, string> = {
  all: "All",
  active: "In progress",
  drafts: "Not started",
  completed: "Completed",
  favourites: "Favourites",
  archived: "Archived",
};

function hrefWith(params: ProjectListParams, patch: Partial<ProjectListParams>) {
  const next = { ...params, ...patch };
  const search = new URLSearchParams();
  if (next.q) search.set("q", next.q);
  if (next.filter !== "all") search.set("filter", next.filter);
  if (next.sort !== "recent") search.set("sort", next.sort);
  if (next.collection) search.set("collection", next.collection);
  const qs = search.toString();
  return qs ? `${routes.projects}?${qs}` : routes.projects;
}

async function ProjectsContent({
  searchParams,
}: {
  searchParams: PageProps<"/projects">["searchParams"];
}) {
  await requireOnboardedUser(routes.projects);
  const params = parseProjectListParams(await searchParams);
  const [projects, collections] = await Promise.all([listProjects(params), listCollections()]);
  const searching = Boolean(params.q || params.collection || params.filter !== "all");

  return (
    <div className="grid gap-6">
      <ProjectsToolbar params={params} collections={collections} />
      <nav aria-label="Filter projects" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
        {(Object.keys(FILTER_LABELS) as ProjectFilter[]).map((f) => (
          <Link
            key={f}
            href={hrefWith(params, { filter: f })}
            aria-current={params.filter === f ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
              params.filter === f
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card hover:bg-muted",
            )}
          >
            {FILTER_LABELS[f]}
          </Link>
        ))}
      </nav>

      {projects.length > 0 ? (
        <>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {projects.length} {projects.length === 1 ? "project" : "projects"}
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        </>
      ) : searching ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed py-16 text-center">
          <SearchX className="size-8 text-muted-foreground" />
          <p className="font-medium">No projects match</p>
          <Button asChild variant="outline" size="sm">
            <Link href={routes.projects}>Clear filters</Link>
          </Button>
        </div>
      ) : (
        <div className="bg-artboard flex flex-col items-center gap-4 rounded-2xl border py-16 text-center">
          <FolderOpen className="size-8 text-brand-strong" />
          <div className="space-y-1">
            <p className="font-semibold">No projects yet</p>
            <p className="text-sm text-muted-foreground">
              Upload a design you love to start learning.
            </p>
          </div>
          <Button asChild>
            <Link href={routes.projectNew}>
              <Plus /> New project
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}

export default function ProjectsPage({ searchParams }: PageProps<"/projects">) {
  return (
    <Container className="py-10 sm:py-14">
      <div className="mb-8 flex items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold">My projects</h1>
        <Button asChild>
          <Link href={routes.projectNew}>
            <Plus /> New project
          </Link>
        </Button>
      </div>
      <Suspense
        fallback={
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="aspect-[4/3.6] rounded-2xl" />
            ))}
          </div>
        }
      >
        <ProjectsContent searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

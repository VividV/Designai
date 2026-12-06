/* eslint-disable @next/next/no-img-element -- signed, short-lived storage URLs */
import Link from "next/link";
import { ImageIcon } from "lucide-react";

import { FavouriteButton, ProjectMenu } from "@/components/projects/project-actions";
import { StatusBadge } from "@/components/projects/status-badge";
import { relativeTime } from "@/lib/format";
import type { ProjectSummary } from "@/lib/projects/types";
import { routes } from "@/lib/routes";

export function ProjectCard({ project }: { project: ProjectSummary }) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-soft transition-shadow hover:shadow-lifted">
      <Link
        href={routes.project(project.id)}
        className="bg-artboard flex aspect-[4/3] items-center justify-center border-b focus-visible:outline-none"
        tabIndex={-1}
        aria-hidden="true"
      >
        {project.thumbnailUrl ? (
          <img
            src={project.thumbnailUrl}
            alt=""
            className="max-h-full max-w-full object-contain p-4"
            loading="lazy"
          />
        ) : (
          <ImageIcon className="size-8 text-muted-foreground/50" />
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start gap-2">
          <h3 className="min-w-0 flex-1 leading-snug font-semibold">
            <Link
              href={routes.project(project.id)}
              className="line-clamp-2 rounded-sm after:absolute after:inset-0 after:content-[''] focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {project.title}
            </Link>
          </h3>
          <div className="relative z-10 -mt-1 -mr-1 flex">
            <FavouriteButton
              id={project.id}
              title={project.title}
              favourite={project.isFavourite}
            />
            <ProjectMenu id={project.id} title={project.title} archived={project.archived} />
          </div>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <StatusBadge status={project.status} />
          {project.collection && <span className="truncate">{project.collection}</span>}
          <span className="ml-auto">Updated {relativeTime(project.lastActivityAt)}</span>
        </div>
      </div>
    </article>
  );
}

"use client";

import { useRef } from "react";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import type { ProjectListParams } from "@/lib/projects/search";
import { routes } from "@/lib/routes";

const SORT_LABELS: Record<ProjectListParams["sort"], string> = {
  recent: "Recently active",
  newest: "Newest first",
  oldest: "Oldest first",
  title: "Name (A–Z)",
};

const selectClass =
  "h-10 cursor-pointer rounded-lg border border-input bg-card px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30";

/** Plain GET form: works without JavaScript, auto-submits selects when it’s available. */
export function ProjectsToolbar({
  params,
  collections,
}: {
  params: ProjectListParams;
  collections: string[];
}) {
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={formRef}
      action={routes.projects}
      method="get"
      role="search"
      className="flex flex-col gap-3 sm:flex-row"
    >
      <input type="hidden" name="filter" value={params.filter} />
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          name="q"
          defaultValue={params.q}
          placeholder="Search projects"
          aria-label="Search projects"
          maxLength={80}
          className="pl-9"
        />
      </div>
      {collections.length > 0 && (
        <select
          name="collection"
          defaultValue={params.collection ?? ""}
          aria-label="Collection"
          className={selectClass}
          onChange={() => formRef.current?.requestSubmit()}
        >
          <option value="">All collections</option>
          {collections.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      )}
      <select
        name="sort"
        defaultValue={params.sort}
        aria-label="Sort projects"
        className={selectClass}
        onChange={() => formRef.current?.requestSubmit()}
      >
        {Object.entries(SORT_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <noscript>
        <button type="submit">Apply</button>
      </noscript>
    </form>
  );
}

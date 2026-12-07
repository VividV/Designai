"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { Search, SearchX } from "lucide-react";

import { OS_LABEL, Shortcut } from "@/components/library/shortcut";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { LearnerOS } from "@/lib/illustrator/knowledge";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

export type LibraryItem = {
  slug: string;
  name: string;
  category: string;
  categoryLabel: string;
  kind: string;
  difficulty: "beginner" | "intermediate";
  purpose: string;
  shortcut: { windows: readonly string[] | null; mac: readonly string[] | null };
  /** Lowercased name, aliases, purpose and category, for matching. */
  searchText: string;
  /** Pre-rendered on the server (see ToolIcon). */
  icon: React.ReactNode;
};

const KIND_LABEL: Record<string, string> = {
  tool: "Tool",
  panel: "Panel",
  command: "Command",
  effect: "Effect",
};

export function filterLibrary(
  items: readonly LibraryItem[],
  query: string,
  category: string | null,
) {
  const terms = query
    .toLowerCase()
    .replace(/[^a-z0-9+ ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const q = terms.join(" ");
  return items
    .filter((item) => !category || item.category === category)
    .filter((item) => terms.every((t) => item.searchText.includes(t)))
    .sort((a, b) => {
      if (!q) return 0;
      const rank = (i: LibraryItem) => (i.name.toLowerCase().startsWith(q) ? 0 : 1);
      return rank(a) - rank(b);
    });
}

export function LibraryBrowser({
  items,
  categories,
  defaultOs,
}: {
  items: readonly LibraryItem[];
  categories: readonly { value: string; label: string; count: number }[];
  defaultOs: LearnerOS | null;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [os, setOs] = useState<LearnerOS>(defaultOs ?? "windows");
  const deferredQuery = useDeferredValue(query);
  const results = useMemo(
    () => filterLibrary(items, deferredQuery, category),
    [items, deferredQuery, category],
  );

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools, e.g. circle, mask, gradient"
            aria-label="Search the library"
            className="pl-9"
          />
        </div>
        <div
          role="group"
          aria-label="Shortcut keys for"
          className="flex w-fit items-center gap-1 rounded-lg border bg-card p-1"
        >
          {(["windows", "macos"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={os === value}
              onClick={() => setOs(value)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                os === value
                  ? "bg-muted font-medium"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {OS_LABEL[value]} shortcuts
            </button>
          ))}
        </div>
      </div>

      <div
        role="group"
        aria-label="Filter by category"
        className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1"
      >
        {[{ value: null, label: "All", count: items.length }, ...categories].map((c) => {
          const active = category === c.value;
          return (
            <button
              key={c.value ?? "all"}
              type="button"
              aria-pressed={active}
              onClick={() => setCategory(c.value)}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card hover:bg-muted",
              )}
            >
              {c.label}{" "}
              <span className={active ? "opacity-75" : "text-muted-foreground"}>{c.count}</span>
            </button>
          );
        })}
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {results.length} {results.length === 1 ? "entry" : "entries"}
      </p>

      {results.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((item) => (
            <li key={item.slug}>
              <Link
                href={routes.libraryTool(item.slug)}
                className="group flex h-full flex-col gap-3 rounded-2xl border bg-card p-5 shadow-soft transition-shadow hover:shadow-lifted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground [&>svg]:size-5">
                    {item.icon}
                  </span>
                  <Shortcut
                    keys={os === "macos" ? item.shortcut.mac : item.shortcut.windows}
                    os={os}
                  />
                </div>
                <div className="space-y-1">
                  <h3 className="font-semibold group-hover:underline">{item.name}</h3>
                  <p className="text-sm text-muted-foreground">{item.purpose}</p>
                </div>
                <p className="mt-auto text-xs text-muted-foreground">
                  {KIND_LABEL[item.kind] ?? item.kind} · {item.categoryLabel}
                  {item.difficulty === "intermediate" && " · Intermediate"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed py-16 text-center">
          <SearchX aria-hidden="true" className="size-8 text-muted-foreground" />
          <p className="font-medium">Nothing matches “{query}”</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Try a simpler word like “circle”, “colour” or “cut”, or browse by category.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setQuery("");
              setCategory(null);
            }}
          >
            Clear search
          </Button>
        </div>
      )}
    </div>
  );
}

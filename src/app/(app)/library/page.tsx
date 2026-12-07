import type { Metadata } from "next";
import { Suspense } from "react";

import { Container } from "@/components/layout/container";
import { LibraryBrowser, type LibraryItem } from "@/components/library/library-browser";
import { ToolIcon } from "@/components/library/tool-icon";
import { requireOnboardedUser } from "@/lib/auth/session";
import { glossary, listTools, toolCategories } from "@/lib/illustrator/knowledge";
import { CATEGORY_LABELS } from "@/lib/illustrator/schema";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Learning Library",
  description: "Every Illustrator tool used in DesignTutor tutorials, explained for beginners.",
};

function libraryItems(): LibraryItem[] {
  return listTools().map((tool) => ({
    slug: tool.slug,
    name: tool.name,
    category: tool.category,
    categoryLabel: CATEGORY_LABELS[tool.category],
    kind: tool.kind,
    difficulty: tool.difficulty,
    purpose: tool.purpose,
    shortcut: tool.shortcut,
    searchText: [tool.name, ...tool.aliases, tool.purpose, CATEGORY_LABELS[tool.category]]
      .join(" ")
      .toLowerCase(),
    icon: <ToolIcon name={tool.icon} />,
  }));
}

/** Reads the learner's profile so shortcuts default to their operating system. */
async function PersonalisedBrowser({ items }: { items: LibraryItem[] }) {
  const { profile } = await requireOnboardedUser(routes.library);
  return (
    <LibraryBrowser
      items={items}
      categories={toolCategories()}
      defaultOs={profile.operating_system ?? null}
    />
  );
}

export default function LibraryPage() {
  const items = libraryItems();
  const terms = glossary();
  return (
    <Container className="py-10 sm:py-14">
      <header className="mb-8 max-w-2xl space-y-2">
        <p className="text-sm font-medium text-brand-strong">Learning Library</p>
        <h1 className="text-3xl font-semibold sm:text-4xl">Illustrator tools, explained simply</h1>
        <p className="text-muted-foreground">
          Every tool our tutorials use: where to find it, its shortcut, how to use it and the
          mistakes beginners usually make.
        </p>
      </header>

      <Suspense
        fallback={<LibraryBrowser items={items} categories={toolCategories()} defaultOs={null} />}
      >
        <PersonalisedBrowser items={items} />
      </Suspense>

      <section aria-labelledby="glossary" className="mt-16 border-t pt-10">
        <h2 id="glossary" className="text-2xl font-semibold">
          Glossary
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">Words you’ll see in your tutorials.</p>
        <dl className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2">
          {terms.map((entry) => (
            <div key={entry.term} id={`term-${entry.term.toLowerCase().replace(/\s+/g, "-")}`}>
              <dt className="font-medium">{entry.term}</dt>
              <dd className="mt-1 text-sm text-muted-foreground">{entry.definition}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Container>
  );
}

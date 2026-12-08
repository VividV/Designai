import {
  formatKeys,
  listTools,
  toolForLearner,
  type Availability,
} from "@/lib/illustrator/knowledge";
import { routes } from "@/lib/routes";

/** What the plan view needs about a tool, already resolved for the learner. */
export type ToolInfo = {
  slug: string;
  name: string;
  /** Shortcut for the learner's OS (or both, when unknown), e.g. "⇧ M". */
  shortcut: string | null;
  availability: Availability;
  /** Where to find it in Illustrator, from the knowledge base. */
  location: string;
  href: string;
};

/** Small per-learner map of every tool, so the browser doesn't load the knowledge base. */
export function toolInfoForLearner(learner: {
  os: string | null;
  illustratorVersion: string | null;
}): Record<string, ToolInfo> {
  return Object.fromEntries(
    listTools().map((tool) => {
      const view = toolForLearner(tool, { os: learner.os, version: learner.illustratorVersion });
      const shortcut =
        view.shortcuts.length === 0
          ? null
          : view.shortcuts.length === 1
            ? formatKeys(view.shortcuts[0]!.keys)
            : view.shortcuts
                .map((s) => `${s.os === "macos" ? "Mac" : "Win"} ${formatKeys(s.keys)}`)
                .join(" · ");
      return [
        tool.slug,
        {
          slug: tool.slug,
          name: tool.name,
          shortcut,
          availability: view.availability,
          location: tool.location.description,
          href: routes.libraryTool(tool.slug),
        },
      ];
    }),
  );
}

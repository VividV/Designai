import { Kbd } from "@/components/ui/kbd";
import type { LearnerOS } from "@/lib/illustrator/knowledge";

export const OS_LABEL: Record<LearnerOS, string> = { windows: "Windows", macos: "Mac" };

/** A shortcut chip, or a quiet "No shortcut" note. */
export function Shortcut({
  keys,
  os,
  showOs = false,
}: {
  keys: readonly string[] | null;
  os: LearnerOS;
  showOs?: boolean;
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {showOs && <span className="text-xs text-muted-foreground">{OS_LABEL[os]}</span>}
      {keys ? (
        <Kbd keys={keys} />
      ) : (
        <span className="text-xs text-muted-foreground">No shortcut</span>
      )}
    </span>
  );
}

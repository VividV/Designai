import { Badge } from "@/components/ui/badge";
import { STATUS_LABELS } from "@/lib/projects/types";
import type { ProjectStatus } from "@/lib/supabase/database.types";

const VARIANT: Record<
  ProjectStatus,
  "secondary" | "brand" | "success" | "warning" | "info" | "destructive"
> = {
  draft: "secondary",
  uploaded: "info",
  analysing: "brand",
  analysed: "warning",
  planned: "info",
  generating: "brand",
  ready: "info",
  in_progress: "brand",
  completed: "success",
  failed: "destructive",
};

export function StatusBadge({ status }: { status: ProjectStatus }) {
  return <Badge variant={VARIANT[status]}>{STATUS_LABELS[status]}</Badge>;
}

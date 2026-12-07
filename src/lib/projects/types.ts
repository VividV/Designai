import type { CropRect, Rotation } from "@/lib/uploads/constants";
import type { AssetKind, ProjectStatus } from "@/lib/supabase/database.types";

/** Asset as sent to the browser: signed URLs only, never storage paths. */
export type AssetDTO = {
  id: string;
  kind: AssetKind;
  position: number;
  originalFilename: string | null;
  sourceFormat: string;
  width: number | null;
  height: number | null;
  rotation: Rotation;
  crop: CropRect | null;
  thumbnailUrl: string | null;
  workingUrl: string | null;
  sourceUrl: string | null;
};

export type ProjectSummary = {
  id: string;
  title: string;
  description: string | null;
  status: ProjectStatus;
  collection: string | null;
  isFavourite: boolean;
  archived: boolean;
  lastActivityAt: string;
  createdAt: string;
  thumbnailUrl: string | null;
};

export const STATUS_LABELS: Record<ProjectStatus, string> = {
  draft: "Draft",
  uploaded: "Ready to analyse",
  analysing: "Analysing",
  analysed: "Review analysis",
  planned: "Plan ready",
  generating: "Building",
  ready: "Tutorial ready",
  in_progress: "In progress",
  completed: "Completed",
  failed: "Needs attention",
};

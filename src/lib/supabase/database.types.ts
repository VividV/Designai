/**
 * Database types mirroring supabase/migrations. Once a Supabase project is
 * linked, regenerate with `npm run db:types` and diff against this file.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Timestamp = string;
type Uuid = string;

export type SkillLevel = "absolute_beginner" | "beginner" | "intermediate";
export type OperatingSystem = "windows" | "macos";
export type ProjectStatus =
  | "draft"
  | "uploaded"
  | "analysing"
  | "analysed"
  | "planned"
  | "generating"
  | "ready"
  | "in_progress"
  | "completed"
  | "failed";
export type GenerationStatus = "queued" | "running" | "succeeded" | "failed";
export type AssetKind = "primary" | "reference";
export type MessageRole = "user" | "assistant";
export type PlanTier = "free" | "pro";
export type SubscriptionStatus = "active" | "non_renewing" | "attention" | "cancelled" | "expired";
export type UsageKind =
  | "design_analysis"
  | "construction_plan"
  | "tutorial_generation"
  | "tutor_message"
  | "screenshot_feedback";

/** Build Insert/Update shapes: `Req` keys required on insert, rest optional. */
type Table<Row, Req extends keyof Row> = {
  Row: Row;
  Insert: Pick<Row, Req> & Partial<Omit<Row, Req>>;
  Update: Partial<Row>;
  Relationships: [];
};

export type ProfileRow = {
  id: Uuid;
  display_name: string | null;
  avatar_url: string | null;
  skill_level: SkillLevel;
  operating_system: OperatingSystem | null;
  illustrator_version: string | null;
  learning_goals: string[];
  onboarded_at: Timestamp | null;
  ai_training_consent: boolean;
  consent_updated_at: Timestamp | null;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type IllustratorToolRow = {
  id: Uuid;
  slug: string;
  name: string;
  category: string;
  icon: string | null;
  shortcut_windows: string | null;
  shortcut_mac: string | null;
  toolbar_location: string;
  menu_path: string | null;
  purpose: string;
  beginner_explanation: string;
  instructions: Json;
  common_mistakes: string[];
  related_slugs: string[];
  examples: string[];
  min_version: string | null;
  version_notes: Json;
  kind: "tool" | "panel" | "command" | "effect";
  difficulty: "beginner" | "intermediate";
  aliases: string[];
  data: Json;
  content_version: number;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type ProjectRow = {
  id: Uuid;
  user_id: Uuid;
  title: string;
  description: string | null;
  status: ProjectStatus;
  collection: string | null;
  is_favourite: boolean;
  archived_at: Timestamp | null;
  completed_at: Timestamp | null;
  last_activity_at: Timestamp;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type ProjectAssetRow = {
  id: Uuid;
  project_id: Uuid;
  user_id: Uuid;
  kind: AssetKind;
  storage_path: string;
  original_filename: string | null;
  mime_type: string;
  byte_size: number;
  width: number | null;
  height: number | null;
  sha256: string | null;
  position: number;
  source_format: "jpeg" | "png" | "webp" | "svg" | "pdf";
  original_path: string | null;
  working_path: string | null;
  thumbnail_path: string | null;
  rotation: number;
  crop: Json | null;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type DesignAnalysisRow = {
  id: Uuid;
  project_id: Uuid;
  user_id: Uuid;
  version: number;
  status: GenerationStatus;
  provider: string | null;
  model: string | null;
  is_mock: boolean;
  schema_version: number;
  result: Json | null;
  overall_confidence: number | null;
  user_corrections: Json | null;
  confirmed_at: Timestamp | null;
  error_message: string | null;
  attempts: number;
  asset_id: Uuid | null;
  asset_fingerprint: string | null;
  started_at: Timestamp | null;
  completed_at: Timestamp | null;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type ConstructionPlanRow = {
  id: Uuid;
  project_id: Uuid;
  user_id: Uuid;
  analysis_id: Uuid;
  analysis_fingerprint: string;
  version: number;
  status: GenerationStatus;
  provider: string | null;
  model: string | null;
  is_mock: boolean;
  schema_version: number;
  result: Json | null;
  error_message: string | null;
  attempts: number;
  started_at: Timestamp | null;
  completed_at: Timestamp | null;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type TutorialRow = {
  id: Uuid;
  project_id: Uuid;
  user_id: Uuid;
  analysis_id: Uuid | null;
  plan_id: Uuid | null;
  version: number;
  started_at: Timestamp | null;
  completed_at: Timestamp | null;
  overview: Json | null;
  learner: Json | null;
  status: GenerationStatus;
  title: string | null;
  summary: string | null;
  difficulty: "beginner" | "intermediate" | "advanced" | null;
  estimated_minutes: number | null;
  illustrator_version: string | null;
  construction_plan: Json | null;
  provider: string | null;
  model: string | null;
  is_mock: boolean;
  schema_version: number;
  error_message: string | null;
  attempts: number;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type TutorialStepRow = {
  id: Uuid;
  tutorial_id: Uuid;
  user_id: Uuid;
  step_number: number;
  title: string;
  objective: string;
  tool_slug: string | null;
  tool_name: string;
  content: Json;
  visual: Json | null;
  created_at: Timestamp;
};

export type UserProgressRow = {
  id: Uuid;
  user_id: Uuid;
  tutorial_id: Uuid;
  current_step: number;
  completed_steps: number[];
  completion_percentage: number;
  skills_practised: string[];
  started_at: Timestamp;
  last_activity_at: Timestamp;
  completed_at: Timestamp | null;
  updated_at: Timestamp;
};

export type ProgressUploadRow = {
  id: Uuid;
  user_id: Uuid;
  tutorial_id: Uuid;
  step_number: number;
  storage_path: string;
  mime_type: string;
  byte_size: number;
  feedback_status: GenerationStatus;
  feedback: Json | null;
  provider: string | null;
  model: string | null;
  is_mock: boolean;
  error_message: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type TutorConversationRow = {
  id: Uuid;
  user_id: Uuid;
  tutorial_id: Uuid;
  title: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type TutorMessageRow = {
  id: Uuid;
  conversation_id: Uuid;
  user_id: Uuid;
  role: MessageRole;
  content: string;
  step_number: number | null;
  progress_upload_id: Uuid | null;
  provider: string | null;
  model: string | null;
  is_mock: boolean;
  created_at: Timestamp;
};

export type SubscriptionRow = {
  id: Uuid;
  user_id: Uuid;
  plan: PlanTier;
  status: SubscriptionStatus;
  paystack_customer_code: string | null;
  paystack_subscription_code: string | null;
  paystack_email_token: string | null;
  paystack_plan_code: string | null;
  current_period_start: Timestamp | null;
  current_period_end: Timestamp | null;
  cancel_at_period_end: boolean;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type UsageRecordRow = {
  id: Uuid;
  user_id: Uuid;
  kind: UsageKind;
  quantity: number;
  provider: string | null;
  model: string | null;
  is_mock: boolean;
  input_tokens: number | null;
  output_tokens: number | null;
  estimated_cost_usd: number | null;
  project_id: Uuid | null;
  metadata: Json;
  created_at: Timestamp;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<ProfileRow, "id">;
      illustrator_tools: Table<
        IllustratorToolRow,
        "slug" | "name" | "category" | "toolbar_location" | "purpose" | "beginner_explanation"
      >;
      projects: Table<ProjectRow, "title">;
      project_assets: Table<
        ProjectAssetRow,
        "project_id" | "user_id" | "storage_path" | "mime_type" | "byte_size"
      >;
      design_analyses: Table<DesignAnalysisRow, "project_id" | "user_id">;
      construction_plans: Table<
        ConstructionPlanRow,
        "project_id" | "user_id" | "analysis_id" | "analysis_fingerprint"
      >;
      tutorials: Table<TutorialRow, "project_id" | "user_id">;
      tutorial_steps: Table<
        TutorialStepRow,
        "tutorial_id" | "user_id" | "step_number" | "title" | "objective" | "tool_name" | "content"
      >;
      user_progress: Table<UserProgressRow, "tutorial_id">;
      progress_uploads: Table<
        ProgressUploadRow,
        "tutorial_id" | "step_number" | "storage_path" | "mime_type" | "byte_size"
      >;
      tutor_conversations: Table<TutorConversationRow, "tutorial_id">;
      tutor_messages: Table<TutorMessageRow, "conversation_id" | "user_id" | "role" | "content">;
      subscriptions: Table<SubscriptionRow, "user_id">;
      usage_records: Table<UsageRecordRow, "user_id" | "kind">;
    };
    Views: Record<never, never>;
    Functions: {
      complete_tutorial: {
        Args: { p_tutorial_id: Uuid; p_tutorial: Json; p_steps: Json };
        Returns: undefined;
      };
    };
    Enums: {
      skill_level: SkillLevel;
      operating_system: OperatingSystem;
      project_status: ProjectStatus;
      generation_status: GenerationStatus;
      asset_kind: AssetKind;
      message_role: MessageRole;
      plan_tier: PlanTier;
      subscription_status: SubscriptionStatus;
      usage_kind: UsageKind;
    };
    CompositeTypes: Record<never, never>;
  };
};

import { z } from "zod";

import { ILLUSTRATOR_VERSION_VALUES } from "@/lib/illustrator/versions";

import { displayNameSchema } from "./auth";

export const SKILL_LEVELS = [
  {
    value: "absolute_beginner",
    label: "Brand new",
    description: "I’ve never used Illustrator, or only opened it once.",
  },
  {
    value: "beginner",
    label: "Beginner",
    description: "I know the basics like drawing shapes and choosing colours.",
  },
  {
    value: "intermediate",
    label: "Getting comfortable",
    description: "I’ve used the Pen tool and Pathfinder before.",
  },
] as const;

export const OPERATING_SYSTEMS = [
  { value: "windows", label: "Windows", hint: "Shortcuts use Ctrl and Alt" },
  { value: "macos", label: "macOS", hint: "Shortcuts use ⌘ Cmd and ⌥ Option" },
] as const;

export const LEARNING_GOALS = [
  { value: "logos", label: "Logos" },
  { value: "illustrations", label: "Illustrations" },
  { value: "patterns", label: "Patterns & textiles" },
  { value: "typography", label: "Typography" },
  { value: "icons", label: "Icons" },
  { value: "fashion", label: "Fashion illustration" },
  { value: "packaging", label: "Packaging" },
  { value: "social", label: "Social media graphics" },
] as const;

const goalValues = LEARNING_GOALS.map((g) => g.value) as [string, ...string[]];

export const profileSchema = z.object({
  displayName: displayNameSchema,
  skillLevel: z.enum(["absolute_beginner", "beginner", "intermediate"], {
    error: "Choose the option that sounds most like you.",
  }),
  operatingSystem: z.enum(["windows", "macos"], {
    error: "Choose your computer’s operating system.",
  }),
  illustratorVersion: z.enum(ILLUSTRATOR_VERSION_VALUES, {
    error: "Choose your Illustrator version, or “Not sure”.",
  }),
  learningGoals: z.array(z.enum(goalValues)).max(goalValues.length).default([]),
  aiTrainingConsent: z.boolean().default(false),
});

export type ProfileInput = z.infer<typeof profileSchema>;

/** Read the profile form's FormData into a plain object for validation. */
export function profileFormToInput(formData: FormData) {
  return {
    displayName: formData.get("displayName") ?? "",
    skillLevel: formData.get("skillLevel") ?? undefined,
    operatingSystem: formData.get("operatingSystem") ?? undefined,
    illustratorVersion: formData.get("illustratorVersion") ?? undefined,
    learningGoals: formData.getAll("learningGoals").map(String),
    aiTrainingConsent: formData.get("aiTrainingConsent") === "on",
  };
}

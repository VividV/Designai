/**
 * Illustrator versions a learner can choose during onboarding. Tutorials use
 * this to mention differences in tool locations between versions.
 */
export const ILLUSTRATOR_VERSIONS = [
  { value: "2026", label: "Illustrator 2026 (version 30)" },
  { value: "2025", label: "Illustrator 2025 (version 29)" },
  { value: "2024", label: "Illustrator 2024 (version 28)" },
  { value: "2023", label: "Illustrator 2023 (version 27)" },
  { value: "older", label: "An older version" },
  { value: "newer", label: "A newer version than these" },
  { value: "unsure", label: "Not sure / not installed yet" },
] as const;

export type IllustratorVersion = (typeof ILLUSTRATOR_VERSIONS)[number]["value"];

export const ILLUSTRATOR_VERSION_VALUES = ILLUSTRATOR_VERSIONS.map((v) => v.value) as [
  IllustratorVersion,
  ...IllustratorVersion[],
];

export function illustratorVersionLabel(value: string | null | undefined): string {
  return ILLUSTRATOR_VERSIONS.find((v) => v.value === value)?.label ?? "Not set";
}

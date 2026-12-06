"use client";

import { useActionState } from "react";
import { Check } from "lucide-react";

import { FormMessage } from "@/components/forms/form-message";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ILLUSTRATOR_VERSIONS } from "@/lib/illustrator/versions";
import type { ProfileRow } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { initialFormState, type FormState } from "@/lib/validation/auth";
import { LEARNING_GOALS, OPERATING_SYSTEMS, SKILL_LEVELS } from "@/lib/validation/profile";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

export type ProfileDefaults = Pick<
  ProfileRow,
  | "display_name"
  | "skill_level"
  | "operating_system"
  | "illustrator_version"
  | "learning_goals"
  | "ai_training_consent"
>;

function Section({
  title,
  description,
  error,
  children,
}: {
  title: string;
  description?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="grid gap-3" aria-invalid={error ? true : undefined}>
      <legend className="mb-3">
        <span className="block font-medium">{title}</span>
        {description && (
          <span className="mt-1 block text-sm text-muted-foreground">{description}</span>
        )}
      </legend>
      {children}
      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
    </fieldset>
  );
}

/** Choice card built on a real radio/checkbox input (keyboard + screen reader friendly). */
function ChoiceCard({
  type,
  name,
  value,
  defaultChecked,
  label,
  description,
}: {
  type: "radio" | "checkbox";
  name: string;
  value: string;
  defaultChecked?: boolean;
  label: string;
  description?: string;
}) {
  return (
    <label className="group relative flex cursor-pointer items-start gap-3 rounded-xl border bg-card p-4 transition-colors hover:bg-subtle has-checked:border-brand has-checked:bg-accent/40 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/40">
      <input
        type={type}
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 flex size-4 shrink-0 items-center justify-center border border-input bg-card peer-checked:border-brand peer-checked:bg-brand",
          type === "radio" ? "rounded-full" : "rounded",
        )}
      >
        <Check
          className="size-3 text-brand-foreground opacity-0 group-has-checked:opacity-100"
          strokeWidth={3}
        />
      </span>
      <span className="grid gap-0.5">
        <span className="text-sm font-medium">{label}</span>
        {description && <span className="text-sm text-muted-foreground">{description}</span>}
      </span>
    </label>
  );
}

export function ProfileForm({
  action,
  defaults,
  submitLabel,
}: {
  action: Action;
  defaults: ProfileDefaults;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  const e = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="grid gap-10" noValidate>
      <FormMessage state={state} />

      <div className="grid gap-2">
        <Label htmlFor="displayName">What should we call you?</Label>
        <Input
          id="displayName"
          name="displayName"
          autoComplete="given-name"
          maxLength={80}
          defaultValue={defaults.display_name ?? ""}
          aria-invalid={e.displayName ? true : undefined}
          aria-describedby={e.displayName ? "displayName-error" : undefined}
          className="max-w-sm"
        />
        {e.displayName && (
          <p id="displayName-error" className="text-xs font-medium text-destructive">
            {e.displayName}
          </p>
        )}
      </div>

      <Section
        title="How much Illustrator have you used?"
        description="We’ll adjust how much each step explains."
        error={e.skillLevel}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          {SKILL_LEVELS.map((s) => (
            <ChoiceCard
              key={s.value}
              type="radio"
              name="skillLevel"
              value={s.value}
              label={s.label}
              description={s.description}
              defaultChecked={defaults.skill_level === s.value}
            />
          ))}
        </div>
      </Section>

      <Section
        title="Which computer do you use?"
        description="So keyboard shortcuts match your keyboard."
        error={e.operatingSystem}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {OPERATING_SYSTEMS.map((o) => (
            <ChoiceCard
              key={o.value}
              type="radio"
              name="operatingSystem"
              value={o.value}
              label={o.label}
              description={o.hint}
              defaultChecked={defaults.operating_system === o.value}
            />
          ))}
        </div>
      </Section>

      <div className="grid gap-2">
        <Label htmlFor="illustratorVersion">Which version of Illustrator do you have?</Label>
        <p className="text-sm text-muted-foreground">
          In Illustrator, open Help → About Illustrator (Windows) or Illustrator → About Illustrator
          (macOS) to check.
        </p>
        <select
          id="illustratorVersion"
          name="illustratorVersion"
          defaultValue={defaults.illustrator_version ?? ""}
          aria-invalid={e.illustratorVersion ? true : undefined}
          aria-describedby={e.illustratorVersion ? "illustratorVersion-error" : undefined}
          className="h-10 max-w-sm cursor-pointer rounded-lg border border-input bg-card px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30 aria-invalid:border-destructive"
        >
          <option value="" disabled>
            Choose a version…
          </option>
          {ILLUSTRATOR_VERSIONS.map((v) => (
            <option key={v.value} value={v.value}>
              {v.label}
            </option>
          ))}
        </select>
        {e.illustratorVersion && (
          <p id="illustratorVersion-error" className="text-xs font-medium text-destructive">
            {e.illustratorVersion}
          </p>
        )}
      </div>

      <Section
        title="What would you like to design?"
        description="Optional — pick as many as you like."
      >
        <div className="flex flex-wrap gap-2">
          {LEARNING_GOALS.map((g) => (
            <label
              key={g.value}
              className="cursor-pointer rounded-full border bg-card px-4 py-2 text-sm transition-colors hover:bg-subtle has-checked:border-brand has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/40"
            >
              <input
                type="checkbox"
                name="learningGoals"
                value={g.value}
                defaultChecked={defaults.learning_goals.includes(g.value)}
                className="sr-only"
              />
              {g.label}
            </label>
          ))}
        </div>
      </Section>

      <Section title="Your data">
        <ChoiceCard
          type="checkbox"
          name="aiTrainingConsent"
          value="on"
          defaultChecked={defaults.ai_training_consent}
          label="Allow my uploads to help improve AI models"
          description="Off by default. Your designs are always private, and are never used for training unless you turn this on. You can change this anytime."
        />
      </Section>

      <div>
        <SubmitButton size="lg" pendingLabel="Saving…">
          {submitLabel}
        </SubmitButton>
      </div>
    </form>
  );
}

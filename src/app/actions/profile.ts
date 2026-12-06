"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";

import { requireUser, getProfile } from "@/lib/auth/session";
import { routes } from "@/lib/routes";
import { createClient } from "@/lib/supabase/server";
import { toFieldErrors, type FormState } from "@/lib/validation/auth";
import { profileFormToInput, profileSchema } from "@/lib/validation/profile";

async function saveProfile(
  formData: FormData,
  { completeOnboarding }: { completeOnboarding: boolean },
) {
  // Re-authorise inside the action; never trust the client.
  const user = await requireUser();
  const parsed = profileSchema.safeParse(profileFormToInput(formData));
  if (!parsed.success) {
    return {
      ok: false as const,
      state: { status: "error", fieldErrors: toFieldErrors(parsed.error) } satisfies FormState,
    };
  }

  const current = await getProfile(user.id);
  const now = new Date().toISOString();
  const input = parsed.data;
  const consentChanged = (current?.ai_training_consent ?? false) !== input.aiTrainingConsent;

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: input.displayName,
      skill_level: input.skillLevel,
      operating_system: input.operatingSystem,
      illustrator_version: input.illustratorVersion,
      learning_goals: input.learningGoals,
      ai_training_consent: input.aiTrainingConsent,
      ...(consentChanged ? { consent_updated_at: now } : {}),
      ...(completeOnboarding && !current?.onboarded_at ? { onboarded_at: now } : {}),
    })
    .eq("id", user.id);

  if (error) {
    console.error("[profile] update failed", error.code);
    return {
      ok: false as const,
      state: {
        status: "error",
        message: "We couldn’t save your profile. Please try again.",
      } satisfies FormState,
    };
  }
  return { ok: true as const };
}

export async function completeOnboardingAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await saveProfile(formData, { completeOnboarding: true });
  if (!result.ok) return result.state;
  redirect(routes.dashboard);
}

export async function updateProfileAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await saveProfile(formData, { completeOnboarding: false });
  if (!result.ok) return result.state;
  refresh();
  return { status: "success", message: "Your settings have been saved." };
}

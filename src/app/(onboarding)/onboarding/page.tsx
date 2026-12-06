import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";

import { completeOnboardingAction } from "@/app/actions/profile";
import { Container } from "@/components/layout/container";
import { ProfileForm } from "@/components/profile/profile-form";
import { Skeleton } from "@/components/ui/skeleton";
import { getProfile, requireUser } from "@/lib/auth/session";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Welcome" };

async function OnboardingForm() {
  const user = await requireUser(routes.onboarding);
  const profile = await getProfile(user.id);
  if (profile?.onboarded_at) redirect(routes.dashboard);

  return (
    <ProfileForm
      action={completeOnboardingAction}
      submitLabel="Start learning"
      defaults={{
        display_name: profile?.display_name ?? "",
        skill_level: profile?.skill_level ?? "absolute_beginner",
        operating_system: profile?.operating_system ?? null,
        illustrator_version: profile?.illustrator_version ?? null,
        learning_goals: profile?.learning_goals ?? [],
        ai_training_consent: profile?.ai_training_consent ?? false,
      }}
    />
  );
}

export default function OnboardingPage() {
  return (
    <Container className="max-w-3xl py-12 sm:py-16">
      <div className="mb-10 space-y-3">
        <p className="text-sm font-medium text-brand-strong">Welcome to DesignTutor</p>
        <h1 className="font-display text-4xl sm:text-5xl">Let’s set up your lessons</h1>
        <p className="text-muted-foreground">
          A few quick questions so every tutorial matches your experience, your computer and your
          version of Illustrator. You can change these later in Settings.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-[640px] rounded-2xl" />}>
        <OnboardingForm />
      </Suspense>
    </Container>
  );
}

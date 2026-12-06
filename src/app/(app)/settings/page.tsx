import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { updateProfileAction } from "@/app/actions/profile";
import { Container } from "@/components/layout/container";
import { ProfileForm } from "@/components/profile/profile-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { requireUser, getProfile } from "@/lib/auth/session";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Profile & settings" };

async function SettingsContent() {
  const user = await requireUser(routes.settings);
  const profile = await getProfile(user.id);

  return (
    <div className="grid gap-8">
      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>Signed in as {user.email ?? "your account"}.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild variant="outline" size="sm">
            <Link href={routes.forgotPassword}>Change password</Link>
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Learning profile</CardTitle>
          <CardDescription>
            Tutorials and the AI tutor use these to tailor explanations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            action={updateProfileAction}
            submitLabel="Save changes"
            defaults={{
              display_name: profile?.display_name ?? "",
              skill_level: profile?.skill_level ?? "absolute_beginner",
              operating_system: profile?.operating_system ?? null,
              illustrator_version: profile?.illustrator_version ?? null,
              learning_goals: profile?.learning_goals ?? [],
              ai_training_consent: profile?.ai_training_consent ?? false,
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Container className="max-w-3xl py-10 sm:py-14">
      <h1 className="mb-8 text-3xl font-semibold">Profile & settings</h1>
      <Suspense fallback={<Skeleton className="h-[720px] rounded-2xl" />}>
        <SettingsContent />
      </Suspense>
    </Container>
  );
}

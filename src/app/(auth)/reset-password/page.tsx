import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthHeading } from "@/components/auth/auth-heading";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/session";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Choose a new password" };

/** Reached from the recovery email link, which signs the user in first. */
async function Gate() {
  await requireUser(routes.resetPassword);
  return <ResetPasswordForm />;
}

export default function ResetPasswordPage() {
  return (
    <>
      <AuthHeading
        title="Choose a new password"
        description="You’ll use it the next time you sign in."
      />
      <Suspense fallback={<Skeleton className="h-48" />}>
        <Gate />
      </Suspense>
    </>
  );
}

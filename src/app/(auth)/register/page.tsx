import type { Metadata } from "next";
import Link from "next/link";

import { AuthHeading } from "@/components/auth/auth-heading";
import { NotConfiguredNotice } from "@/components/auth/not-configured-notice";
import { RegisterForm } from "@/components/auth/register-form";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Create your account" };

export default function RegisterPage() {
  return (
    <>
      <AuthHeading
        title="Start learning for free"
        description="Create an account to turn designs you love into step-by-step lessons."
      />
      <NotConfiguredNotice />
      <RegisterForm />
      <p className="mt-6 text-center text-xs text-muted-foreground">
        Your uploads stay private and are never used to train AI models without your permission.
      </p>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={routes.login}
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </>
  );
}

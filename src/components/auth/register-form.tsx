"use client";

import { useActionState } from "react";
import { MailCheck } from "lucide-react";

import { signUpAction } from "@/app/actions/auth";
import { FormField } from "@/components/forms/form-field";
import { FormMessage } from "@/components/forms/form-message";
import { PasswordInput } from "@/components/forms/password-input";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { initialFormState } from "@/lib/validation/auth";

export function RegisterForm() {
  const [state, action] = useActionState(signUpAction, initialFormState);

  if (state.status === "success") {
    return (
      <div
        className="space-y-4 rounded-2xl border bg-card p-6 text-center shadow-soft"
        role="status"
      >
        <MailCheck className="mx-auto size-8 text-brand-strong" />
        <h2 className="font-semibold">Check your inbox</h2>
        <p className="text-sm text-muted-foreground">{state.message}</p>
        <p className="text-xs text-muted-foreground">
          Can’t find it? Check your spam folder. The link expires after 24 hours.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-5" noValidate>
      <FormMessage state={state} />
      <FormField label="Your name" error={state.fieldErrors?.displayName}>
        {(p) => (
          <Input
            {...p}
            name="displayName"
            autoComplete="given-name"
            required
            maxLength={80}
            defaultValue={state.values?.displayName}
          />
        )}
      </FormField>
      <FormField label="Email" error={state.fieldErrors?.email}>
        {(p) => (
          <Input
            {...p}
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            defaultValue={state.values?.email}
          />
        )}
      </FormField>
      <FormField
        label="Password"
        hint="At least 8 characters, with a letter and a number."
        error={state.fieldErrors?.password}
      >
        {(p) => (
          <PasswordInput
            {...p}
            name="password"
            autoComplete="new-password"
            required
            minLength={8}
          />
        )}
      </FormField>
      <SubmitButton size="lg" pendingLabel="Creating your account…">
        Create account
      </SubmitButton>
    </form>
  );
}

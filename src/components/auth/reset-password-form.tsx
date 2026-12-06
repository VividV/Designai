"use client";

import { useActionState } from "react";

import { updatePasswordAction } from "@/app/actions/auth";
import { FormField } from "@/components/forms/form-field";
import { FormMessage } from "@/components/forms/form-message";
import { PasswordInput } from "@/components/forms/password-input";
import { SubmitButton } from "@/components/forms/submit-button";
import { initialFormState } from "@/lib/validation/auth";

export function ResetPasswordForm() {
  const [state, action] = useActionState(updatePasswordAction, initialFormState);
  return (
    <form action={action} className="grid gap-5" noValidate>
      <FormMessage state={state} />
      <FormField
        label="New password"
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
      <FormField label="Confirm new password" error={state.fieldErrors?.confirmPassword}>
        {(p) => (
          <PasswordInput {...p} name="confirmPassword" autoComplete="new-password" required />
        )}
      </FormField>
      <SubmitButton size="lg" pendingLabel="Saving…">
        Save new password
      </SubmitButton>
    </form>
  );
}

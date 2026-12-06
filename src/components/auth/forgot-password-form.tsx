"use client";

import { useActionState } from "react";

import { requestPasswordResetAction } from "@/app/actions/auth";
import { FormField } from "@/components/forms/form-field";
import { FormMessage } from "@/components/forms/form-message";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { initialFormState } from "@/lib/validation/auth";

export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordResetAction, initialFormState);
  return (
    <form action={action} className="grid gap-5" noValidate>
      <FormMessage state={state} />
      {state.status !== "success" && (
        <>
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
          <SubmitButton size="lg" pendingLabel="Sending…">
            Send reset link
          </SubmitButton>
        </>
      )}
    </form>
  );
}

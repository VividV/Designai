"use client";

import { useActionState } from "react";

import { FormField } from "@/components/forms/form-field";
import { FormMessage } from "@/components/forms/form-message";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { initialFormState, type FormState } from "@/lib/validation/auth";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

export function ProjectDetailsForm({
  action,
  defaults,
  collections,
  submitLabel,
  onSuccess,
}: {
  action: Action;
  defaults?: { title?: string; description?: string | null; collection?: string | null };
  collections: string[];
  submitLabel: string;
  onSuccess?: () => void;
}) {
  const [state, formAction] = useActionState(async (prev: FormState, fd: FormData) => {
    const next = await action(prev, fd);
    if (next.status === "success") onSuccess?.();
    return next;
  }, initialFormState);
  const v = state.values;

  return (
    <form action={formAction} className="grid gap-6" noValidate>
      <FormMessage state={state} />
      <FormField label="Project name" error={state.fieldErrors?.title}>
        {(p) => (
          <Input
            {...p}
            name="title"
            required
            maxLength={120}
            placeholder="e.g. Hibiscus logo"
            defaultValue={v?.title ?? defaults?.title ?? ""}
          />
        )}
      </FormField>
      <FormField
        label="What do you want to recreate?"
        hint="Describe the parts you care about — e.g. “Just the flower, not the text. I love the gradient petals.”"
        error={state.fieldErrors?.description}
      >
        {(p) => (
          <Textarea
            {...p}
            name="description"
            rows={4}
            maxLength={2000}
            defaultValue={v?.description ?? defaults?.description ?? ""}
          />
        )}
      </FormField>
      <FormField
        label="Collection (optional)"
        hint="Group related projects, e.g. “Logos” or “Client work”."
        error={state.fieldErrors?.collection}
      >
        {(p) => (
          <>
            <Input
              {...p}
              name="collection"
              maxLength={60}
              list="collection-options"
              defaultValue={v?.collection ?? defaults?.collection ?? ""}
              className="max-w-sm"
            />
            <datalist id="collection-options">
              {collections.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </>
        )}
      </FormField>
      <div>
        <SubmitButton pendingLabel="Saving…">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}

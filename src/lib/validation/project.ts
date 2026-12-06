import { z } from "zod";

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((v) => (v === "" ? null : v));

export const projectDetailsSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Give your project a name.")
    .max(120, "Use 120 characters or fewer."),
  description: optionalText(2000, "Use 2,000 characters or fewer."),
  collection: optionalText(60, "Use 60 characters or fewer."),
});

export type ProjectDetailsInput = z.infer<typeof projectDetailsSchema>;

export function projectDetailsFromForm(formData: FormData) {
  return {
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    collection: String(formData.get("collection") ?? ""),
  };
}

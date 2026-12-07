import { FlaskConical } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const COPY = {
  analysis: {
    title: "Mock analysis — not produced by AI",
    body: "AI isn’t connected on this site, so this is sample data for testing the app. Only the colours were measured from your image. Don’t use it to learn from.",
  },
  plan: {
    title: "Mock plan — not produced by AI",
    body: "AI isn’t connected on this site, so this plan was made by simple fixed rules for testing the app. It may not be the best way to build your design.",
  },
} as const;

/** Shown wherever mock (non-AI) output appears. Never remove or soften. */
export function MockNotice({ kind = "analysis" }: { kind?: keyof typeof COPY }) {
  const copy = COPY[kind];
  return (
    <Alert variant="warning" data-testid="mock-notice">
      <FlaskConical />
      <AlertTitle>{copy.title}</AlertTitle>
      <AlertDescription>{copy.body}</AlertDescription>
    </Alert>
  );
}

import { FlaskConical } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/** Shown wherever mock (non-AI) output appears. Never remove or soften. */
export function MockNotice() {
  return (
    <Alert variant="warning" data-testid="mock-notice">
      <FlaskConical />
      <AlertTitle>Mock analysis — not produced by AI</AlertTitle>
      <AlertDescription>
        AI isn’t connected on this site, so this is sample data for testing the app. Only the
        colours were measured from your image. Don’t use it to learn from.
      </AlertDescription>
    </Alert>
  );
}

"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Sentry capture is wired in Phase 14; keep the digest for support requests.
    console.error(error);
  }, [error]);

  return (
    <main id="main" className="flex flex-1 items-center justify-center px-6 py-24">
      <div className="max-w-md space-y-5 text-center">
        <h1 className="font-display text-4xl">Something went wrong</h1>
        <p className="text-muted-foreground">
          An unexpected error stopped this page from loading. Your work is saved — try again, and if
          it keeps happening, contact support
          {error.digest ? (
            <>
              {" "}
              with reference <code className="font-mono text-foreground">{error.digest}</code>
            </>
          ) : null}
          .
        </p>
        <Button onClick={reset}>
          <RotateCcw /> Try again
        </Button>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, BookOpen, ClipboardCheck, Loader2, Pencil, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { MockNotice } from "@/components/analysis/mock-notice";
import {
  formatElapsed,
  isActiveJob,
  requestJson,
  useElapsedSeconds,
} from "@/components/jobs/job-client";
import { PlanResult } from "@/components/plan/plan-result";
import { BuildTutorialButton } from "@/components/tutorial/tutorial-panel";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ToolInfo } from "@/lib/planning/tool-info";
import type { PlanDTO } from "@/lib/planning/types";
import { routes } from "@/lib/routes";

const POLL_MS = 2500;

const requestPlan = async (url: string, init?: RequestInit) =>
  (await requestJson<{ plan: PlanDTO | null }>(url, init)).plan ?? null;

export function PlanPanel({
  projectId,
  initial,
  tools,
  partNames,
  canPlan,
  tutorial,
}: {
  projectId: string;
  initial: PlanDTO | null;
  tools: Record<string, ToolInfo>;
  partNames: Record<string, string>;
  /** A successful, current analysis exists to plan from. */
  canPlan: boolean;
  /** The latest tutorial, if any: which plan it came from and how it's doing. */
  tutorial: { planId: string | null; status: string } | null;
}) {
  const router = useRouter();
  const [plan, setPlan] = useState(initial);
  const [starting, setStarting] = useState(false);
  const endpoint = `/api/projects/${projectId}/plan`;
  const active = isActiveJob(plan);
  const elapsed = useElapsedSeconds(plan?.startedAt ?? plan?.createdAt ?? null, active);
  const wasActive = useRef(active);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const id = setInterval(async () => {
      try {
        const next = await requestPlan(endpoint);
        if (!cancelled) setPlan(next);
      } catch {
        // Transient network error: keep polling.
      }
    }, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [active, endpoint]);

  useEffect(() => {
    if (wasActive.current && !active) router.refresh();
    wasActive.current = active;
  }, [active, router]);

  /** Re-plan from the analysis as it was last confirmed or saved. */
  const retry = useCallback(async () => {
    setStarting(true);
    try {
      setPlan(await requestPlan(endpoint, { method: "POST", body: "{}" }));
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setStarting(false);
    }
  }, [endpoint]);

  const editLink = (
    <Button asChild variant="outline">
      <Link href={routes.projectReview(projectId)}>
        <Pencil /> Edit the analysis
      </Link>
    </Button>
  );

  if (!plan) {
    return (
      <div className="grid justify-items-center gap-5 rounded-2xl border bg-card px-6 py-14 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <ClipboardCheck className="size-6" aria-hidden="true" />
        </span>
        <div className="max-w-md space-y-2">
          <h2 className="text-xl font-semibold">No build plan yet</h2>
          <p className="text-sm text-muted-foreground">
            {canPlan
              ? "Check the analysis of your design and confirm it. We’ll then plan how to build it, step by step."
              : "Analyse your design first. Then check the analysis and we’ll plan how to build it."}
          </p>
        </div>
        <Button asChild size="lg">
          <Link
            href={canPlan ? routes.projectReview(projectId) : routes.projectAnalysis(projectId)}
          >
            {canPlan ? "Check the analysis" : "Go to analysis"}
          </Link>
        </Button>
      </div>
    );
  }

  if (active) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="grid justify-items-center gap-4 rounded-2xl border bg-card px-6 py-14 text-center"
      >
        <Loader2 className="size-8 animate-spin text-brand-strong" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold">
            {plan.status === "queued" ? "Getting ready…" : "Planning your build…"}
          </p>
          <p className="text-sm text-muted-foreground">
            We’re choosing the right tools and the best order to build your design. This usually
            takes a minute or two. You can leave this page.
          </p>
        </div>
        <p className="font-mono text-xs text-muted-foreground" aria-hidden="true">
          {formatElapsed(elapsed)}
        </p>
      </div>
    );
  }

  if (plan.status === "failed") {
    return (
      <div className="grid gap-4">
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>The plan didn’t finish</AlertTitle>
          <AlertDescription>{plan.errorMessage ?? "Please try again."}</AlertDescription>
        </Alert>
        <div className="flex flex-wrap gap-3">
          <Button onClick={retry} disabled={starting || !canPlan}>
            {starting ? <Loader2 className="animate-spin" /> : <RefreshCw />} Try again
          </Button>
          {editLink}
        </div>
      </div>
    );
  }

  const canWriteTutorial = !!plan.result && !plan.outdated;
  // A tutorial from this plan that's done or being written; failed ones can be retried here.
  const hasTutorial =
    tutorial?.planId === plan.id && (tutorial.status === "succeeded" || isActiveJob(tutorial));

  return (
    <div className="grid gap-6">
      {plan.isMock && <MockNotice kind="plan" />}
      {plan.outdated && (
        <Alert variant="info">
          <AlertCircle />
          <AlertTitle>Your analysis has changed since this plan</AlertTitle>
          <AlertDescription>
            <p>Confirm the analysis again to get a plan that matches it.</p>
            <Link href={routes.projectReview(projectId)} className="font-medium underline">
              Check and confirm
            </Link>
          </AlertDescription>
        </Alert>
      )}
      {plan.result ? (
        <PlanResult plan={plan.result} tools={tools} partNames={partNames} />
      ) : (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>This plan can’t be displayed</AlertTitle>
          <AlertDescription>Please make a new plan.</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-wrap items-center gap-3 border-t pt-6">
        {hasTutorial ? (
          <Button asChild size="lg">
            <Link href={routes.projectTutorial(projectId)}>
              <BookOpen /> {isActiveJob(tutorial) ? "View tutorial progress" : "Open my tutorial"}
            </Link>
          </Button>
        ) : (
          canWriteTutorial && <BuildTutorialButton projectId={projectId} />
        )}
        {editLink}
        <p className="basis-full text-xs text-muted-foreground">
          Plan {plan.version}
          {plan.isMock ? " · mock data" : ""}.{" "}
          {hasTutorial
            ? "Your tutorial was written from this plan."
            : canWriteTutorial
              ? "Happy with the plan? We’ll turn it into clear steps you can follow in Illustrator."
              : ""}
        </p>
      </div>
    </div>
  );
}

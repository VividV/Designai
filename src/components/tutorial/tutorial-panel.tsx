"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, BookOpen, ClipboardList, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { MockNotice } from "@/components/analysis/mock-notice";
import {
  formatElapsed,
  isActiveJob,
  requestJson,
  useElapsedSeconds,
} from "@/components/jobs/job-client";
import { TutorialView } from "@/components/tutorial/tutorial-view";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ToolInfo } from "@/lib/planning/tool-info";
import { routes } from "@/lib/routes";
import type { TutorialDTO } from "@/lib/tutorials/types";

const POLL_MS = 2500;

const requestTutorial = async (url: string, init?: RequestInit) =>
  (await requestJson<{ tutorial: TutorialDTO | null }>(url, init)).tutorial ?? null;

/** Start writing a tutorial from the current plan. Shared by the plan and tutorial pages. */
export function useStartTutorial(projectId: string, onStarted: (t: TutorialDTO | null) => void) {
  const [starting, setStarting] = useState(false);
  const start = useCallback(async () => {
    setStarting(true);
    try {
      onStarted(
        await requestTutorial(`/api/projects/${projectId}/tutorial`, {
          method: "POST",
          body: "{}",
        }),
      );
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setStarting(false);
    }
  }, [projectId, onStarted]);
  return { start, starting };
}

/** "Build my tutorial" on the plan page: starts the job, then opens the tutorial page. */
export function BuildTutorialButton({ projectId }: { projectId: string }) {
  const router = useRouter();
  const onStarted = useCallback(
    () => router.push(routes.projectTutorial(projectId)),
    [router, projectId],
  );
  const { start, starting } = useStartTutorial(projectId, onStarted);
  return (
    <Button size="lg" onClick={start} disabled={starting}>
      {starting ? <Loader2 className="animate-spin" /> : <BookOpen />} Build my tutorial
    </Button>
  );
}

export function TutorialPanel({
  projectId,
  initial,
  tools,
  partNames,
  canWrite,
}: {
  projectId: string;
  initial: TutorialDTO | null;
  tools: Record<string, ToolInfo>;
  partNames: Record<string, string>;
  /** A succeeded, current build plan exists to write from. */
  canWrite: boolean;
}) {
  const router = useRouter();
  const [tutorial, setTutorial] = useState(initial);
  const endpoint = `/api/projects/${projectId}/tutorial`;
  const active = isActiveJob(tutorial);
  const elapsed = useElapsedSeconds(tutorial?.startedAt ?? tutorial?.createdAt ?? null, active);
  const wasActive = useRef(active);
  const { start, starting } = useStartTutorial(projectId, setTutorial);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const id = setInterval(async () => {
      try {
        const next = await requestTutorial(endpoint);
        if (!cancelled) setTutorial(next);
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

  const planLink = (
    <Button asChild variant="outline">
      <Link href={routes.projectPlan(projectId)}>
        <ClipboardList /> View build plan
      </Link>
    </Button>
  );

  if (!tutorial) {
    return (
      <div className="grid justify-items-center gap-5 rounded-2xl border bg-card px-6 py-14 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <BookOpen className="size-6" aria-hidden="true" />
        </span>
        <div className="max-w-md space-y-2">
          <h2 className="text-xl font-semibold">No tutorial yet</h2>
          <p className="text-sm text-muted-foreground">
            {canWrite
              ? "Your build plan is ready. We’ll turn it into clear steps you can follow in Illustrator."
              : "Make a build plan first. Your tutorial is written from it."}
          </p>
        </div>
        {canWrite ? (
          <Button size="lg" onClick={start} disabled={starting}>
            {starting ? <Loader2 className="animate-spin" /> : <BookOpen />} Build my tutorial
          </Button>
        ) : (
          <Button asChild size="lg">
            <Link href={routes.projectPlan(projectId)}>Go to build plan</Link>
          </Button>
        )}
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
            {tutorial.status === "queued" ? "Getting ready…" : "Writing your tutorial…"}
          </p>
          <p className="text-sm text-muted-foreground">
            We’re writing each step and checking every tool against our Illustrator guide. This
            usually takes two or three minutes. You can leave this page.
          </p>
        </div>
        <p className="font-mono text-xs text-muted-foreground" aria-hidden="true">
          {formatElapsed(elapsed)}
        </p>
      </div>
    );
  }

  const rewrite = (
    <Button onClick={start} disabled={starting || !canWrite}>
      {starting ? <Loader2 className="animate-spin" /> : <RefreshCw />}{" "}
      {tutorial.status === "failed" ? "Try again" : "Write a new tutorial"}
    </Button>
  );

  if (tutorial.status === "failed") {
    return (
      <div className="grid gap-4">
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>The tutorial didn’t finish</AlertTitle>
          <AlertDescription>{tutorial.errorMessage ?? "Please try again."}</AlertDescription>
        </Alert>
        <div className="flex flex-wrap gap-3">
          {rewrite}
          {planLink}
        </div>
      </div>
    );
  }

  const readable =
    tutorial.steps &&
    tutorial.overview &&
    tutorial.title &&
    tutorial.summary &&
    tutorial.difficulty;

  return (
    <div className="grid gap-6">
      {tutorial.isMock && <MockNotice kind="tutorial" />}
      {tutorial.outdated && (
        <Alert variant="info">
          <AlertCircle />
          <AlertTitle>Your build plan has changed since this tutorial</AlertTitle>
          <AlertDescription>
            <p>
              {canWrite
                ? "Write a new tutorial to match the latest plan."
                : "Confirm your analysis and make a new plan, then write a new tutorial."}
            </p>
            <Link href={routes.projectPlan(projectId)} className="font-medium underline">
              Go to build plan
            </Link>
          </AlertDescription>
        </Alert>
      )}
      {readable ? (
        <TutorialView
          title={tutorial.title!}
          summary={tutorial.summary!}
          difficulty={tutorial.difficulty!}
          estimatedMinutes={tutorial.estimatedMinutes ?? 0}
          overview={tutorial.overview!}
          steps={tutorial.steps!}
          tools={tools}
          partNames={partNames}
        />
      ) : (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>This tutorial can’t be displayed</AlertTitle>
          <AlertDescription>Please write a new one.</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-wrap items-center gap-3 border-t pt-6">
        {(tutorial.outdated || !readable) && canWrite && rewrite}
        {planLink}
        <p className="basis-full text-xs text-muted-foreground">
          Tutorial {tutorial.version}
          {tutorial.isMock ? " · mock data" : ""}. Shortcuts and tool locations come from our
          Illustrator guide, matched to your computer and Illustrator version.
        </p>
      </div>
    </div>
  );
}

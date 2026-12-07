"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowRight, Loader2, RefreshCw, ScanSearch, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { AnalysisResult } from "@/components/analysis/analysis-result";
import { MockNotice } from "@/components/analysis/mock-notice";
import {
  formatElapsed,
  isActiveJob,
  requestJson,
  useElapsedSeconds,
} from "@/components/jobs/job-client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { AnalysisDTO } from "@/lib/analysis/types";
import { routes } from "@/lib/routes";

const POLL_MS = 2500;
const isActive = (a: AnalysisDTO | null) => isActiveJob(a);
const requestAnalysis = async (url: string, init?: RequestInit) =>
  (await requestJson<{ analysis: AnalysisDTO | null }>(url, init)).analysis ?? null;

export function AnalysisPanel({
  projectId,
  initial,
  hasPrimary,
  imageUrl,
}: {
  projectId: string;
  initial: AnalysisDTO | null;
  hasPrimary: boolean;
  imageUrl: string | null;
}) {
  const router = useRouter();
  const [analysis, setAnalysis] = useState(initial);
  const [starting, setStarting] = useState(false);
  const endpoint = `/api/projects/${projectId}/analysis`;
  const active = isActive(analysis);
  const elapsed = useElapsedSeconds(analysis?.startedAt ?? analysis?.createdAt ?? null, active);
  const wasActive = useRef(active);

  // Poll while a job is queued or running.
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const id = setInterval(async () => {
      try {
        const next = await requestAnalysis(endpoint);
        if (!cancelled) setAnalysis(next);
      } catch {
        // Transient network error: keep polling.
      }
    }, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [active, endpoint]);

  // When a job finishes, refresh server data (project status badge, etc).
  useEffect(() => {
    if (wasActive.current && !active) router.refresh();
    wasActive.current = active;
  }, [active, router]);

  const start = useCallback(async () => {
    setStarting(true);
    try {
      setAnalysis(await requestAnalysis(endpoint, { method: "POST", body: "{}" }));
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setStarting(false);
    }
  }, [endpoint]);

  if (!hasPrimary) {
    return (
      <Alert variant="info">
        <AlertCircle />
        <AlertTitle>Add a main reference first</AlertTitle>
        <AlertDescription>
          Upload the design you want to recreate, then come back to analyse it.
        </AlertDescription>
      </Alert>
    );
  }

  if (!analysis) {
    return (
      <div className="bg-artboard grid justify-items-center gap-5 rounded-2xl border px-6 py-14 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <ScanSearch className="size-6" aria-hidden="true" />
        </span>
        <div className="max-w-md space-y-2">
          <h2 className="text-xl font-semibold">Analyse your design</h2>
          <p className="text-sm text-muted-foreground">
            We’ll look at your main reference and break it into shapes, colours and text, and
            estimate how hard it is to recreate. You’ll be able to check and correct the result.
          </p>
        </div>
        <Button size="lg" onClick={start} disabled={starting}>
          {starting ? <Loader2 className="animate-spin" /> : <ScanSearch />}
          {starting ? "Starting…" : "Analyse design"}
        </Button>
        <p className="flex max-w-md items-start gap-2 text-left text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Your image is sent to our AI provider only to analyse it, with its metadata removed. It is
          never used to train AI models.
        </p>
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
            {analysis.status === "queued" ? "Getting ready…" : "Analysing your design…"}
          </p>
          <p className="text-sm text-muted-foreground">
            This usually takes under two minutes. You can leave this page — the analysis keeps
            going.
          </p>
        </div>
        <p className="font-mono text-xs text-muted-foreground" aria-hidden="true">
          {formatElapsed(elapsed)}
        </p>
      </div>
    );
  }

  if (analysis.status === "failed") {
    return (
      <div className="grid gap-4">
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>The analysis didn’t finish</AlertTitle>
          <AlertDescription>{analysis.errorMessage ?? "Please try again."}</AlertDescription>
        </Alert>
        <div>
          <Button onClick={start} disabled={starting}>
            {starting ? <Loader2 className="animate-spin" /> : <RefreshCw />} Try again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      {analysis.isMock && <MockNotice />}
      {analysis.outdated && (
        <Alert variant="info">
          <AlertCircle />
          <AlertTitle>Your reference image has changed</AlertTitle>
          <AlertDescription>
            You replaced, cropped or rotated the main reference after this analysis. Re-analyse to
            match the current image.
          </AlertDescription>
        </Alert>
      )}
      {analysis.result ? (
        <AnalysisResult result={analysis.result} imageUrl={analysis.outdated ? null : imageUrl} />
      ) : (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>This analysis can’t be displayed</AlertTitle>
          <AlertDescription>Please re-analyse the design.</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-wrap items-center gap-3 border-t pt-6">
        {analysis.result && !analysis.outdated && (
          <Button asChild>
            <Link href={routes.projectReview(projectId)}>
              Check and confirm <ArrowRight />
            </Link>
          </Button>
        )}
        <Button variant="outline" onClick={start} disabled={starting}>
          {starting ? <Loader2 className="animate-spin" /> : <RefreshCw />} Re-analyse
        </Button>
        <p className="basis-full text-xs text-muted-foreground">
          Analysis {analysis.version}
          {analysis.isMock ? " · mock data" : ""}. Next, check the parts and colours, fix anything
          that’s wrong, and we’ll plan how to build it.
        </p>
      </div>
    </div>
  );
}

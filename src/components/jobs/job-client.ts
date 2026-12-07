"use client";

import { useEffect, useState } from "react";

type JobLike = { status: string } | null | undefined;

export const isActiveJob = (job: JobLike) => job?.status === "queued" || job?.status === "running";

/** JSON request to our API; throws an Error with the server's learner-facing message. */
export async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  const body = (await res.json().catch(() => null)) as
    (T & { error?: { message: string; code?: string } }) | null;
  if (!res.ok) {
    throw new Error(body?.error?.message ?? "Something went wrong. Please try again.");
  }
  return body as T;
}

/** Seconds since `since`, ticking while `active`. */
export function useElapsedSeconds(since: string | null, active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return since ? Math.max(0, Math.round((now - new Date(since).getTime()) / 1000)) : 0;
}

export const formatElapsed = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

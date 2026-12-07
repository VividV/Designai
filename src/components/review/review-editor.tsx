"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CircleHelp,
  Layers,
  Loader2,
  NotebookPen,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Type,
} from "lucide-react";
import { toast } from "sonner";

import { ConfidenceBadge } from "@/components/analysis/analysis-result";
import { MockNotice } from "@/components/analysis/mock-notice";
import { requestJson } from "@/components/jobs/job-client";
import { ColourField } from "@/components/review/colour-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { COLOUR_ROLE_LABEL, FONT_CATEGORY_LABEL, GEOMETRY_LABEL } from "@/lib/analysis/labels";
import { reviewFormValues, reviewInputSchema, type ReviewInput } from "@/lib/analysis/review";
import {
  COLOUR_ROLES,
  FONT_CATEGORIES,
  GEOMETRIES,
  type AnalysisComponent,
} from "@/lib/analysis/schema";
import type { ReviewDTO } from "@/lib/planning/types";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

type Part = ReviewInput["components"][number] & { key: string };
type Swatch = ReviewInput["palette"][number] & { key: string };
type TextItem = ReviewInput["typography"][number] & { key: string };
type Form = { parts: Part[]; palette: Swatch[]; text: TextItem[]; notes: string };

const MAX_PARTS = 30;
const MAX_COLOURS = 12;
const MAX_TEXT = 10;
const NOTES_MAX = 500;

const selectClass =
  "h-10 w-full cursor-pointer rounded-lg border border-input bg-card px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50";

// Keys for items added in the browser. Initial items get keys from their
// position, so server and client render identical ids.
let keySeq = 0;
const newKey = () => `new${++keySeq}`;

function toForm(review: ReviewDTO): Form {
  const v = reviewFormValues(review.analysisId, review.analysis, review.notes);
  return {
    parts: v.components.map((c, i) => ({ ...c, key: c.id ?? `part${i}` })),
    palette: v.palette.map((p, i) => ({ ...p, key: `colour${i}` })),
    text: v.typography.map((t, i) => ({ ...t, key: `text${i}` })),
    notes: v.notes ?? "",
  };
}

function toPayload(analysisId: string, form: Form): ReviewInput {
  const strip = <T extends { key: string }>(item: T): Omit<T, "key"> => {
    const { key, ...rest } = item;
    void key;
    return rest;
  };
  return {
    analysisId,
    components: form.parts.map(strip),
    palette: form.palette.map(strip),
    typography: form.text.map(strip),
    notes: form.notes,
  };
}

const SECTION_LABEL: Record<string, string> = {
  components: "Part",
  palette: "Colour",
  typography: "Text",
};

/** First validation problem, phrased for the learner ("Part 3: Give it a name"). */
function firstProblem(payload: ReviewInput): string | null {
  const parsed = reviewInputSchema.safeParse(payload);
  if (parsed.success) return null;
  const issue = parsed.error.issues[0]!;
  const [section, index] = issue.path;
  const where =
    typeof section === "string" && typeof index === "number" && SECTION_LABEL[section]
      ? `${SECTION_LABEL[section]} ${index + 1}: `
      : "";
  return `${where}${issue.message}`;
}

function Section({
  id,
  icon: Icon,
  title,
  description,
  children,
}: {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="grid gap-4">
      <div className="space-y-1">
        <h2 id={id} className="flex items-center gap-2 text-lg font-semibold">
          <Icon className="size-5 text-brand-strong" aria-hidden="true" />
          {title}
        </h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function ReviewEditor({
  projectId,
  review: initialReview,
  imageUrl,
  hasPlan,
}: {
  projectId: string;
  review: ReviewDTO;
  imageUrl: string | null;
  hasPlan: boolean;
}) {
  const router = useRouter();
  const [review, setReview] = useState(initialReview);
  const [form, setForm] = useState(() => toForm(initialReview));
  const [saved, setSaved] = useState(() =>
    JSON.stringify(toPayload(initialReview.analysisId, toForm(initialReview))),
  );
  const [busy, setBusy] = useState<"save" | "confirm" | "reset" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const problemRef = useRef<HTMLDivElement>(null);

  const locked = review.lock !== null;
  const disabled = locked || busy !== null;
  const payload = useMemo(() => toPayload(review.analysisId, form), [review.analysisId, form]);
  const dirty = JSON.stringify(payload) !== saved;
  const byId = useMemo(
    () => new Map(review.analysis.components.map((c) => [c.id, c])),
    [review.analysis.components],
  );

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const update = <K extends keyof Form>(key: K, value: Form[K]) => {
    setProblem(null);
    setForm((f) => ({ ...f, [key]: value }));
  };
  const patchItem = <K extends "parts" | "palette" | "text">(
    key: K,
    itemKey: string,
    patch: Partial<Form[K][number]>,
  ) =>
    update(
      key,
      form[key].map((item) => (item.key === itemKey ? { ...item, ...patch } : item)) as Form[K],
    );
  const removeItem = (key: "parts" | "palette" | "text", itemKey: string) =>
    update(key, form[key].filter((item) => item.key !== itemKey) as never);

  function showProblem(message: string) {
    setProblem(message);
    requestAnimationFrame(() => problemRef.current?.focus());
  }

  function applyServerReview(next: ReviewDTO) {
    const nextForm = toForm(next);
    setReview(next);
    setForm(nextForm);
    setSaved(JSON.stringify(toPayload(next.analysisId, nextForm)));
  }

  async function save() {
    const issue = firstProblem(payload);
    if (issue) return showProblem(issue);
    setBusy("save");
    try {
      const { review: next } = await requestJson<{ review: ReviewDTO }>(
        `/api/projects/${projectId}/review`,
        { method: "PUT", body: JSON.stringify({ review: payload }) },
      );
      applyServerReview(next);
      toast.success("Changes saved");
      router.refresh();
    } catch (error) {
      showProblem((error as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function confirm() {
    const issue = firstProblem(payload);
    if (issue) return showProblem(issue);
    setBusy("confirm");
    try {
      await requestJson(`/api/projects/${projectId}/plan`, {
        method: "POST",
        body: JSON.stringify({ review: payload }),
      });
      setSaved(JSON.stringify(payload)); // stored with the plan request; no unload warning
      router.push(routes.projectPlan(projectId));
      router.refresh();
    } catch (error) {
      showProblem((error as Error).message);
      setBusy(null);
    }
  }

  async function reset() {
    setBusy("reset");
    try {
      const { review: next } = await requestJson<{ review: ReviewDTO }>(
        `/api/projects/${projectId}/review`,
        { method: "DELETE", body: JSON.stringify({ analysisId: review.analysisId }) },
      );
      applyServerReview(next);
      toast.success("Back to the original analysis");
      router.refresh();
    } catch (error) {
      showProblem((error as Error).message);
    } finally {
      setBusy(null);
      setResetOpen(false);
    }
  }

  const ordered = [...review.analysis.components].sort((a, b) => a.layer - b.layer);

  return (
    <div className="grid gap-10 pb-28">
      {review.isMock && <MockNotice />}
      {review.lock === "planning" && (
        <Alert variant="info">
          <Loader2 className="animate-spin" />
          <AlertTitle>Your build plan is being made</AlertTitle>
          <AlertDescription>
            <p>You can change the analysis again once the plan is ready.</p>
            <Link href={routes.projectPlan(projectId)} className="font-medium underline">
              View progress
            </Link>
          </AlertDescription>
        </Alert>
      )}
      {review.lock === "outdated" && (
        <Alert variant="warning">
          <AlertCircle />
          <AlertTitle>Your reference image has changed</AlertTitle>
          <AlertDescription>
            <p>Re-analyse the new image before checking it.</p>
            <Link href={routes.projectAnalysis(projectId)} className="font-medium underline">
              Go to analysis
            </Link>
          </AlertDescription>
        </Alert>
      )}
      {review.confirmedAt && !dirty && hasPlan && (
        <Alert variant="success">
          <AlertCircle />
          <AlertTitle>You’ve confirmed this analysis</AlertTitle>
          <AlertDescription>
            <Link href={routes.projectPlan(projectId)} className="font-medium underline">
              See your build plan
            </Link>
          </AlertDescription>
        </Alert>
      )}

      <p className="max-w-2xl text-muted-foreground">
        AI can get things wrong. Fix any part, colour or text that doesn’t match your design. Your
        build plan and tutorial will follow your version.
      </p>

      <Section
        id="review-parts"
        icon={Layers}
        title="Parts"
        description="From the back of the design to the front. Select a part to see where it is."
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          {imageUrl && (
            <div className="lg:sticky lg:top-24 lg:self-start">
              <div
                className="bg-artboard relative overflow-hidden rounded-2xl border"
                style={{
                  aspectRatio: `${review.analysis.image.width} / ${review.analysis.image.height}`,
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
                <img
                  src={imageUrl}
                  alt="Your main reference"
                  className="absolute inset-0 size-full object-contain"
                />
                {ordered.map((c) =>
                  c.box ? (
                    <span
                      key={c.id}
                      aria-hidden="true"
                      className={cn(
                        "pointer-events-none absolute rounded-sm border-2 transition-opacity",
                        selected === c.id
                          ? "border-brand bg-brand/15 opacity-100"
                          : "border-brand/60 opacity-0",
                      )}
                      style={{
                        left: `${c.box.x * 100}%`,
                        top: `${c.box.y * 100}%`,
                        width: `${c.box.width * 100}%`,
                        height: `${c.box.height * 100}%`,
                      }}
                    />
                  ) : null,
                )}
              </div>
            </div>
          )}

          <div className="grid content-start gap-3">
            <ol className="grid gap-3">
              {form.parts.map((part, i) => {
                const source: AnalysisComponent | undefined = part.id
                  ? byId.get(part.id)
                  : undefined;
                const idBase = `part-${part.key}`;
                return (
                  <li
                    key={part.key}
                    className={cn(
                      "grid gap-3 rounded-xl border bg-card p-4 transition-colors",
                      selected !== null && selected === part.id && "border-brand",
                    )}
                    onMouseEnter={() => setSelected(part.id)}
                    onFocusCapture={() => setSelected(part.id)}
                  >
                    <div className="flex items-start gap-2">
                      <span className="mt-2.5 w-6 shrink-0 text-xs text-muted-foreground tabular-nums">
                        {i + 1}.
                      </span>
                      <div className="grid flex-1 gap-1.5">
                        <label htmlFor={`${idBase}-name`} className="sr-only">
                          Part {i + 1} name
                        </label>
                        <Input
                          id={`${idBase}-name`}
                          value={part.name}
                          maxLength={80}
                          onChange={(e) => patchItem("parts", part.key, { name: e.target.value })}
                          disabled={disabled}
                          className="font-medium"
                        />
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          {source ? (
                            source.userAdded ? (
                              <Badge variant="secondary">Added by you</Badge>
                            ) : (
                              <ConfidenceBadge value={source.confidence} />
                            )
                          ) : (
                            <Badge variant="secondary">New</Badge>
                          )}
                          {source?.userEdited && <Badge variant="outline">Edited</Badge>}
                          {!source?.box && (
                            <span className="text-muted-foreground">Not marked on the image</span>
                          )}
                        </div>
                        {source?.uncertainty && (
                          <p className="flex gap-1.5 text-xs text-warning">
                            <CircleHelp className="mt-px size-3.5 shrink-0" aria-hidden="true" />
                            {source.uncertainty}
                          </p>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove part ${i + 1}${part.name ? ` (${part.name})` : ""}`}
                        onClick={() => removeItem("parts", part.key)}
                        disabled={disabled || form.parts.length <= 1}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="grid gap-1.5">
                        <label
                          htmlFor={`${idBase}-shape`}
                          className="text-xs font-medium text-muted-foreground"
                        >
                          Shape
                        </label>
                        <select
                          id={`${idBase}-shape`}
                          value={part.geometry}
                          onChange={(e) =>
                            patchItem("parts", part.key, {
                              geometry: e.target.value as Part["geometry"],
                            })
                          }
                          disabled={disabled}
                          className={selectClass}
                        >
                          {GEOMETRIES.map((g) => (
                            <option key={g} value={g}>
                              {GEOMETRY_LABEL[g]}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="grid gap-1.5">
                        <label
                          htmlFor={`${idBase}-count`}
                          className="text-xs font-medium text-muted-foreground"
                        >
                          How many
                        </label>
                        <Input
                          id={`${idBase}-count`}
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={500}
                          value={part.count}
                          onChange={(e) =>
                            patchItem("parts", part.key, {
                              count: Math.max(
                                1,
                                Math.min(500, Math.round(Number(e.target.value) || 1)),
                              ),
                            })
                          }
                          disabled={disabled}
                        />
                      </div>
                      <ColourField
                        id={`${idBase}-fill`}
                        label="Fill"
                        value={part.fillHex}
                        onChange={(fillHex) => patchItem("parts", part.key, { fillHex })}
                        disabled={disabled}
                      />
                      <ColourField
                        id={`${idBase}-stroke`}
                        label="Outline"
                        value={part.strokeHex}
                        onChange={(strokeHex) => patchItem("parts", part.key, { strokeHex })}
                        disabled={disabled}
                      />
                    </div>
                  </li>
                );
              })}
            </ol>
            <div>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  update("parts", [
                    ...form.parts,
                    {
                      key: newKey(),
                      id: null,
                      name: "",
                      description: "",
                      geometry: "rectangle",
                      count: 1,
                      fillHex: null,
                      strokeHex: null,
                    },
                  ])
                }
                disabled={disabled || form.parts.length >= MAX_PARTS}
              >
                <Plus /> Add a part we missed
              </Button>
            </div>
          </div>
        </div>
      </Section>

      <Section id="review-colours" icon={Palette} title="Colours">
        <ul className="grid gap-3 md:grid-cols-2">
          {form.palette.map((c, i) => {
            const idBase = `colour-${c.key}`;
            return (
              <li key={c.key} className="grid gap-3 rounded-xl border bg-card p-4">
                <div className="flex items-end gap-2">
                  <div className="grid flex-1 gap-1.5">
                    <label
                      htmlFor={`${idBase}-name`}
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Colour {i + 1} name
                    </label>
                    <Input
                      id={`${idBase}-name`}
                      value={c.name}
                      maxLength={60}
                      onChange={(e) => patchItem("palette", c.key, { name: e.target.value })}
                      disabled={disabled}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove colour ${i + 1}${c.name ? ` (${c.name})` : ""}`}
                    onClick={() => removeItem("palette", c.key)}
                    disabled={disabled}
                  >
                    <Trash2 />
                  </Button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <ColourField
                    id={`${idBase}-hex`}
                    label="Colour"
                    value={c.hex}
                    onChange={(hex) => patchItem("palette", c.key, { hex })}
                    disabled={disabled}
                  />
                  <div className="grid gap-1.5">
                    <label
                      htmlFor={`${idBase}-role`}
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Used for
                    </label>
                    <select
                      id={`${idBase}-role`}
                      value={c.role}
                      onChange={(e) =>
                        patchItem("palette", c.key, { role: e.target.value as Swatch["role"] })
                      }
                      disabled={disabled}
                      className={selectClass}
                    >
                      {COLOUR_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {COLOUR_ROLE_LABEL[r]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <div>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              update("palette", [
                ...form.palette,
                { key: newKey(), hex: "#000000", name: "", role: "accent" },
              ])
            }
            disabled={disabled || form.palette.length >= MAX_COLOURS}
          >
            <Plus /> Add a colour
          </Button>
        </div>
      </Section>

      <Section
        id="review-text"
        icon={Type}
        title="Text"
        description="Check the wording. The exact font can’t be identified from an image, so pick the closest style."
      >
        {form.text.length > 0 && (
          <ul className="grid gap-3">
            {form.text.map((t, i) => {
              const idBase = `text-${t.key}`;
              return (
                <li
                  key={t.key}
                  className="grid items-end gap-3 rounded-xl border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_12rem_auto]"
                >
                  <div className="grid gap-1.5">
                    <label
                      htmlFor={`${idBase}-text`}
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Text {i + 1}
                    </label>
                    <Input
                      id={`${idBase}-text`}
                      value={t.text}
                      maxLength={300}
                      onChange={(e) => patchItem("text", t.key, { text: e.target.value })}
                      disabled={disabled}
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <label
                      htmlFor={`${idBase}-font`}
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Font style
                    </label>
                    <select
                      id={`${idBase}-font`}
                      value={t.fontCategory}
                      onChange={(e) =>
                        patchItem("text", t.key, {
                          fontCategory: e.target.value as TextItem["fontCategory"],
                        })
                      }
                      disabled={disabled}
                      className={selectClass}
                    >
                      {FONT_CATEGORIES.map((f) => (
                        <option key={f} value={f}>
                          {FONT_CATEGORY_LABEL[f]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove text ${i + 1}`}
                    onClick={() => removeItem("text", t.key)}
                    disabled={disabled}
                  >
                    <Trash2 />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
        <div>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              update("text", [
                ...form.text,
                { key: newKey(), index: null, text: "", fontCategory: "sans_serif" },
              ])
            }
            disabled={disabled || form.text.length >= MAX_TEXT}
          >
            <Plus /> Add text
          </Button>
        </div>
      </Section>

      <Section
        id="review-notes"
        icon={NotebookPen}
        title="Anything else?"
        description="Optional. For example: “Skip the background” or “The petals should overlap”."
      >
        <div className="grid gap-1.5">
          <label htmlFor="review-notes-input" className="sr-only">
            Notes for your build plan
          </label>
          <Textarea
            id="review-notes-input"
            value={form.notes}
            maxLength={NOTES_MAX}
            rows={3}
            onChange={(e) => update("notes", e.target.value)}
            disabled={disabled}
          />
          <p className="text-right text-xs text-muted-foreground tabular-nums">
            {form.notes.length}/{NOTES_MAX}
          </p>
        </div>
      </Section>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto grid max-w-5xl gap-3 px-4 py-3 sm:px-6">
          {problem && (
            <div
              ref={problemRef}
              tabIndex={-1}
              role="alert"
              className="flex items-start gap-2 text-sm text-destructive outline-none"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {problem}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <p className="mr-auto text-xs text-muted-foreground" aria-live="polite">
              {locked
                ? "Editing is paused."
                : dirty
                  ? "You have unsaved changes."
                  : review.edited
                    ? "Your changes are saved."
                    : "No changes yet."}
            </p>
            {review.edited && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setResetOpen(true)}
                disabled={disabled}
              >
                <RotateCcw /> Undo all my changes
              </Button>
            )}
            <Button type="button" variant="outline" onClick={save} disabled={disabled || !dirty}>
              {busy === "save" ? <Loader2 className="animate-spin" /> : <Save />} Save
            </Button>
            <Button type="button" onClick={confirm} disabled={disabled}>
              {busy === "confirm" ? <Loader2 className="animate-spin" /> : null}
              Looks right — plan my build {busy !== "confirm" && <ArrowRight />}
            </Button>
          </div>
        </div>
      </div>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Undo all your changes?</AlertDialogTitle>
            <AlertDialogDescription>
              This goes back to the analysis exactly as the AI produced it, including parts you
              removed. Your notes will be cleared too.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep my changes</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={reset}>
              Undo changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

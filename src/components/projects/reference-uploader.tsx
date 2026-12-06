"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, CircleCheck, ImagePlus, Loader2, RotateCcw, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ACCEPT_ATTRIBUTE } from "@/lib/uploads/constants";
import { precheckFile, uploadAsset } from "@/lib/uploads/client";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";

type Item = {
  key: string;
  file: File;
  kind: "primary" | "reference";
  state: "queued" | "uploading" | "processing" | "done" | "error";
  progress: number;
  error?: string;
};

/**
 * Drag-and-drop / click-to-browse uploader. Files go straight to private
 * storage, then the server validates and processes them.
 */
export function ReferenceUploader({
  projectId,
  hasPrimary,
  remainingSlots,
}: {
  projectId: string;
  hasPrimary: boolean;
  remainingSlots: number;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [dragging, setDragging] = useState(false);
  const busy = items.some(
    (i) => i.state === "uploading" || i.state === "processing" || i.state === "queued",
  );

  const update = (key: string, patch: Partial<Item>) =>
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  async function run(item: Item) {
    update(item.key, { state: "uploading", progress: 0, error: undefined });
    try {
      await uploadAsset({
        projectId,
        file: item.file,
        kind: item.kind,
        onProgress: (phase, p) => update(item.key, { state: phase, progress: p }),
      });
      update(item.key, { state: "done", progress: 1 });
      router.refresh();
    } catch (error) {
      update(item.key, { state: "error", error: (error as Error).message });
    }
  }

  async function addFiles(list: FileList | File[]) {
    const files = Array.from(list).slice(0, Math.max(0, remainingSlots));
    if (files.length === 0) return;
    const newItems: Item[] = files.map((file, i) => {
      const problem = precheckFile(file);
      return {
        key: `${Date.now()}-${i}-${file.name}`,
        file,
        kind: !hasPrimary && i === 0 ? "primary" : "reference",
        state: problem ? "error" : "queued",
        progress: 0,
        error: problem ?? undefined,
      };
    });
    setItems((prev) => [...prev.filter((p) => p.state !== "done"), ...newItems]);
    // Sequential, so the first file reliably becomes the main reference.
    for (const item of newItems) if (item.state === "queued") await run(item);
  }

  const disabled = remainingSlots <= 0;

  return (
    <div className="grid gap-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) void addFiles(e.dataTransfer.files);
        }}
        className={cn(
          "bg-artboard flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors",
          dragging ? "border-brand bg-accent/40" : "border-border",
          disabled && "opacity-60",
        )}
      >
        <span className="flex size-12 items-center justify-center rounded-2xl border bg-card shadow-soft">
          <ImagePlus className="size-5 text-brand-strong" />
        </span>
        <div className="space-y-1">
          <p className="font-medium">
            {hasPrimary ? "Add more reference images" : "Upload the design you want to recreate"}
          </p>
          <p className="text-sm text-muted-foreground">
            {disabled
              ? "This project has the maximum number of images."
              : "Drag files here, or browse. JPG, PNG, WEBP, SVG or PDF up to 15 MB."}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
        >
          Browse files
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT_ATTRIBUTE}
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            if (e.target.files) void addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {items.length > 0 && (
        <ul className="grid gap-2" aria-live="polite" aria-busy={busy}>
          {items.map((item) => (
            <li
              key={item.key}
              className="flex items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm"
            >
              <span className="shrink-0">
                {item.state === "done" ? (
                  <CircleCheck className="size-4 text-success" />
                ) : item.state === "error" ? (
                  <CircleAlert className="size-4 text-destructive" />
                ) : (
                  <Loader2 className="size-4 animate-spin text-muted-foreground" />
                )}
              </span>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate font-medium">{item.file.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {item.state === "uploading" && `Uploading ${Math.round(item.progress * 100)}%`}
                    {item.state === "processing" && "Checking & preparing…"}
                    {item.state === "queued" && "Waiting…"}
                    {item.state === "done" && "Added"}
                    {item.state === "error" && formatBytes(item.file.size)}
                  </span>
                </div>
                {(item.state === "uploading" || item.state === "processing") && (
                  <Progress
                    value={item.state === "processing" ? 100 : item.progress * 100}
                    className="h-1"
                    aria-label={`Uploading ${item.file.name}`}
                  />
                )}
                {item.error && <p className="text-xs text-destructive">{item.error}</p>}
              </div>
              {item.state === "error" && (
                <div className="flex shrink-0 gap-1">
                  {!precheckFile(item.file) && (
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      onClick={() => run(item)}
                      aria-label={`Retry ${item.file.name}`}
                    >
                      <RotateCcw />
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    onClick={() => setItems((prev) => prev.filter((p) => p.key !== item.key))}
                    aria-label={`Dismiss ${item.file.name}`}
                  >
                    <X />
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

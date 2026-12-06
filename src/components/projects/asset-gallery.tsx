"use client";

/* eslint-disable @next/next/no-img-element -- signed, short-lived storage URLs */

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Crop, Expand, Loader2, MoreHorizontal, Replace, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { CropDialog } from "@/components/projects/crop-dialog";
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
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AssetDTO } from "@/lib/projects/types";
import { ACCEPT_ATTRIBUTE, FORMAT_INFO, type DetectedFormat } from "@/lib/uploads/constants";
import { deleteAsset, editAsset, uploadAsset } from "@/lib/uploads/client";
import { cn } from "@/lib/utils";

function AssetTile({
  projectId,
  asset,
  large,
}: {
  projectId: string;
  asset: AssetDTO;
  large?: boolean;
}) {
  const router = useRouter();
  const replaceInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [cropOpen, setCropOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const name = asset.originalFilename ?? "Reference image";
  const format =
    FORMAT_INFO[asset.sourceFormat as DetectedFormat]?.label ?? asset.sourceFormat.toUpperCase();

  async function act(label: string, fn: () => Promise<unknown>, success: string) {
    setBusy(label);
    try {
      await fn();
      toast.success(success);
      router.refresh();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <figure className="group relative">
      <div
        className={cn(
          "bg-artboard relative flex items-center justify-center overflow-hidden rounded-2xl border",
          large ? "aspect-[4/3]" : "aspect-square",
        )}
      >
        {asset.workingUrl || asset.thumbnailUrl ? (
          <img
            src={(large ? asset.workingUrl : asset.thumbnailUrl) ?? asset.workingUrl ?? ""}
            alt={large ? `Main reference: ${name}` : `Reference: ${name}`}
            className="max-h-full max-w-full object-contain p-3"
            loading={large ? "eager" : "lazy"}
          />
        ) : (
          <p className="text-sm text-muted-foreground">Preview unavailable</p>
        )}
        {busy && (
          <div
            className="absolute inset-0 flex items-center justify-center bg-card/70"
            role="status"
          >
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
            <span className="sr-only">{busy}</span>
          </div>
        )}
        <div className="absolute top-2 right-2 flex gap-1.5">
          <Button
            type="button"
            size="icon-sm"
            variant="outline"
            className="bg-card/90"
            onClick={() => setViewOpen(true)}
            aria-label={`View ${name} larger`}
          >
            <Expand />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                size="icon-sm"
                variant="outline"
                className="bg-card/90"
                aria-label={`Options for ${name}`}
              >
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setCropOpen(true)} disabled={!asset.sourceUrl}>
                <Crop /> Crop & rotate
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => replaceInput.current?.click()}>
                <Replace /> Replace image
              </DropdownMenuItem>
              {asset.kind !== "primary" && (
                <DropdownMenuItem
                  onSelect={() =>
                    act(
                      "Updating…",
                      () => editAsset(projectId, asset.id, { makePrimary: true }),
                      "Main reference updated.",
                    )
                  }
                >
                  <Star /> Make main reference
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirmOpen(true)}>
                <Trash2 /> Remove
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <figcaption className="mt-2 flex items-center gap-2 text-sm">
        {asset.kind === "primary" && <Badge variant="brand">Main</Badge>}
        <span className="truncate text-muted-foreground" title={name}>
          {name}
        </span>
        <span className="ml-auto shrink-0 text-xs text-muted-foreground">{format}</span>
      </figcaption>

      <input
        ref={replaceInput}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) {
            void act(
              "Replacing…",
              () => uploadAsset({ projectId, file, kind: asset.kind, replaceAssetId: asset.id }),
              "Image replaced.",
            );
          }
        }}
      />

      {cropOpen && (
        <CropDialog
          projectId={projectId}
          asset={asset}
          open={cropOpen}
          onOpenChange={setCropOpen}
          onSaved={() => router.refresh()}
        />
      )}

      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="sm:max-w-4xl">
          <DialogTitle className="truncate pr-8">{name}</DialogTitle>
          <DialogDescription className="sr-only">Full-size preview</DialogDescription>
          <div className="bg-artboard flex max-h-[75vh] items-center justify-center overflow-auto rounded-xl border p-4">
            {asset.workingUrl && (
              <img src={asset.workingUrl} alt={name} className="max-h-[70vh] object-contain" />
            )}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this image?</AlertDialogTitle>
            <AlertDialogDescription>
              “{name}” will be deleted from this project. This can’t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() =>
                act("Removing…", () => deleteAsset(projectId, asset.id), "Image removed.")
              }
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </figure>
  );
}

export function AssetGallery({ projectId, assets }: { projectId: string; assets: AssetDTO[] }) {
  const primary = assets.find((a) => a.kind === "primary");
  const references = assets.filter((a) => a.kind !== "primary");
  if (assets.length === 0) return null;
  return (
    <div className="grid gap-6">
      {primary && <AssetTile projectId={projectId} asset={primary} large />}
      {references.length > 0 && (
        <div>
          <h3 className="mb-3 text-sm font-medium text-muted-foreground">Additional references</h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {references.map((a) => (
              <AssetTile key={a.id} projectId={projectId} asset={a} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

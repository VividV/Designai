"use client";

import { useCallback, useState } from "react";
import Cropper, { type Area, type MediaSize } from "react-easy-crop";
import { Loader2, RotateCcw, RotateCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import type { AssetDTO } from "@/lib/projects/types";
import { editAsset } from "@/lib/uploads/client";
import { cn } from "@/lib/utils";

const ASPECTS = [
  { key: "original", label: "Original" },
  { key: "1", label: "Square", value: 1 },
  { key: "4/3", label: "4:3", value: 4 / 3 },
  { key: "3/4", label: "3:4", value: 3 / 4 },
  { key: "16/9", label: "16:9", value: 16 / 9 },
] as const;

type Rotation = 0 | 90 | 180 | 270;

export function CropDialog({
  projectId,
  asset,
  open,
  onOpenChange,
  onSaved,
}: {
  projectId: string;
  asset: AssetDTO;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const [rotation, setRotation] = useState<Rotation>(asset.rotation);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [aspectKey, setAspectKey] = useState<(typeof ASPECTS)[number]["key"]>("original");
  const [media, setMedia] = useState<MediaSize | null>(null);
  const [area, setArea] = useState<Area | null>(null);
  const [saving, setSaving] = useState(false);

  const rotated = rotation === 90 || rotation === 270;
  const originalAspect = media
    ? rotated
      ? media.naturalHeight / media.naturalWidth
      : media.naturalWidth / media.naturalHeight
    : 1;
  const selected = ASPECTS.find((a) => a.key === aspectKey)!;
  const aspect = "value" in selected ? selected.value : originalAspect;

  const onCropComplete = useCallback((_: Area, pixels: Area) => setArea(pixels), []);
  const turn = (delta: 90 | -90) => setRotation((r) => ((r + delta + 360) % 360) as Rotation);

  async function save(reset = false) {
    setSaving(true);
    try {
      await editAsset(
        projectId,
        asset.id,
        reset ? { rotation: 0, crop: null } : { rotation, crop: area },
      );
      toast.success(reset ? "Image restored to the original." : "Image updated.");
      onSaved();
      onOpenChange(false);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Crop & rotate</DialogTitle>
          <DialogDescription>
            Frame just the part of the design you want to learn. Drag to move, and use the slider to
            zoom.
          </DialogDescription>
        </DialogHeader>

        <div className="relative h-[min(60vh,420px)] overflow-hidden rounded-xl bg-foreground/90">
          {asset.sourceUrl && (
            <Cropper
              image={asset.sourceUrl}
              crop={crop}
              zoom={zoom}
              rotation={rotation}
              aspect={aspect}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onCropComplete}
              onMediaLoaded={setMedia}
              showGrid
            />
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <div className="grid gap-2">
            <Label htmlFor="crop-zoom">Zoom</Label>
            <input
              id="crop-zoom"
              type="range"
              min={1}
              max={4}
              step={0.01}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full cursor-pointer accent-[var(--brand)]"
            />
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => turn(-90)}>
              <RotateCcw /> Left
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => turn(90)}>
              <RotateCw /> Right
            </Button>
          </div>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">Shape</legend>
          <div className="flex flex-wrap gap-2">
            {ASPECTS.map((a) => (
              <button
                key={a.key}
                type="button"
                onClick={() => setAspectKey(a.key)}
                aria-pressed={aspectKey === a.key}
                className={cn(
                  "cursor-pointer rounded-full border px-3 py-1.5 text-sm transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                  aspectKey === a.key
                    ? "border-brand bg-accent text-accent-foreground"
                    : "bg-card hover:bg-muted",
                )}
              >
                {a.label}
              </button>
            ))}
          </div>
        </fieldset>

        <DialogFooter className="sm:justify-between">
          <Button type="button" variant="ghost" onClick={() => save(true)} disabled={saving}>
            Reset to original
          </Button>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="button" onClick={() => save()} disabled={saving || !area}>
              {saving && <Loader2 className="animate-spin" />} Save
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

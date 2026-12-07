"use client";

import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Colour picker plus hex text box. `null` means "no colour" (no fill or no
 * outline); the text box accepts "#1d3557" or "1d3557".
 */
export function ColourField({
  id,
  label,
  value,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      {value === null ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-10 justify-start font-normal text-muted-foreground"
          onClick={() => onChange("#000000")}
          disabled={disabled}
          id={id}
        >
          None · add colour
        </Button>
      ) : (
        <div className="flex items-center gap-1.5">
          <input
            type="color"
            aria-label={`${label} colour picker`}
            value={/^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : "#000000"}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            disabled={disabled}
            className="size-10 shrink-0 cursor-pointer rounded-lg border bg-card p-1 disabled:cursor-not-allowed"
          />
          <Input
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            maxLength={7}
            spellCheck={false}
            className="w-24 font-mono uppercase"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Remove ${label.toLowerCase()}`}
            onClick={() => onChange(null)}
            disabled={disabled}
          >
            <X />
          </Button>
        </div>
      )}
    </div>
  );
}

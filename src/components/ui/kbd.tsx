import { cn } from "@/lib/utils";

/**
 * Keyboard shortcut chip. Pass `keys` as an array for chords, e.g.
 * <Kbd keys={["Shift", "M"]} /> renders Shift + M.
 */
function Kbd({
  keys,
  className,
  ...props
}: React.ComponentProps<"span"> & { keys: readonly string[] }) {
  return (
    <span
      data-slot="kbd"
      className={cn("inline-flex items-center gap-1 align-middle", className)}
      aria-label={keys.join(" plus ")}
      {...props}
    >
      {keys.map((key, i) => (
        <span key={`${key}-${i}`} className="inline-flex items-center gap-1" aria-hidden="true">
          {i > 0 && <span className="text-xs text-muted-foreground">+</span>}
          <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-b-2 bg-card px-1.5 font-mono text-[11px] font-medium text-foreground">
            {key}
          </kbd>
        </span>
      ))}
    </span>
  );
}

export { Kbd };

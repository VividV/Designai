/** Decorative panel for auth pages: an anchor-point construction drawing. */
export function AuthAside() {
  return (
    <aside
      aria-hidden="true"
      className="bg-artboard relative hidden overflow-hidden border-l lg:flex lg:flex-col lg:justify-between lg:p-12"
    >
      <svg viewBox="0 0 400 400" className="mx-auto mt-10 w-full max-w-md">
        {/* construction circles */}
        <circle
          cx="200"
          cy="200"
          r="120"
          className="fill-none stroke-muted-foreground/30"
          strokeDasharray="4 4"
        />
        <circle
          cx="200"
          cy="200"
          r="60"
          className="fill-none stroke-muted-foreground/30"
          strokeDasharray="4 4"
        />
        {/* the finished path */}
        <path
          d="M80 260 C 120 120, 280 120, 320 260"
          className="fill-none stroke-foreground"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M80 260 C 140 300, 260 300, 320 260"
          className="fill-brand/15 stroke-brand"
          strokeWidth="3"
        />
        {/* handles */}
        <path d="M80 260 L120 120 M320 260 L280 120" className="stroke-brand" strokeWidth="1.5" />
        <circle cx="120" cy="120" r="6" className="fill-brand" />
        <circle cx="280" cy="120" r="6" className="fill-brand" />
        {/* anchors */}
        <rect
          x="72"
          y="252"
          width="16"
          height="16"
          rx="2"
          className="fill-card stroke-foreground"
          strokeWidth="2"
        />
        <rect
          x="312"
          y="252"
          width="16"
          height="16"
          rx="2"
          className="fill-card stroke-foreground"
          strokeWidth="2"
        />
      </svg>
      <div className="max-w-md space-y-3">
        <p className="font-display text-4xl leading-tight">
          Every design is just simple shapes,{" "}
          <em className="text-brand-strong">built in the right order.</em>
        </p>
        <p className="text-sm text-muted-foreground">
          DesignTutor shows you the order, the tools, and why — one step at a time.
        </p>
      </div>
    </aside>
  );
}

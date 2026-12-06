import Link from "next/link";

import { cn } from "@/lib/utils";
import { siteConfig } from "@/lib/site";

/**
 * Brand mark: a Bézier curve with its anchor points and a direction handle —
 * the most fundamental idea in vector drawing.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("size-8 shrink-0", className)}
    >
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <path
        d="M8 22C10 12 22 20 24 10"
        className="stroke-primary-foreground"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M24 10L27 6.5" className="stroke-brand" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="27" cy="6.5" r="1.6" className="fill-brand" />
      <rect x="6" y="20" width="4" height="4" rx="0.8" className="fill-primary-foreground" />
      <rect x="22" y="8" width="4" height="4" rx="0.8" className="fill-brand" />
    </svg>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-lg font-semibold tracking-tight focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
        className,
      )}
    >
      <LogoMark />
      <span className="text-[15px]">
        DesignTutor <span className="text-brand-strong">AI</span>
      </span>
      <span className="sr-only">{siteConfig.name} home</span>
    </Link>
  );
}

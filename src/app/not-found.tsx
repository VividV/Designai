import Link from "next/link";

import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main" className="bg-artboard flex flex-1 items-center justify-center px-6 py-24">
      <div className="max-w-md space-y-5 rounded-2xl border bg-card p-10 text-center shadow-soft">
        <LogoMark className="mx-auto size-10" />
        <p className="font-mono text-sm text-muted-foreground">404</p>
        <h1 className="font-display text-4xl">This page is off the artboard</h1>
        <p className="text-muted-foreground">
          The page you were looking for doesn’t exist or may have moved.
        </p>
        <Button asChild>
          <Link href="/">Back to home</Link>
        </Button>
      </div>
    </main>
  );
}

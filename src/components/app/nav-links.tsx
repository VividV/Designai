"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

type Items = readonly { href: string; label: string }[];

/** Reads the URL, so it must render inside <Suspense> (see NavLinksFallback). */
export function NavLinks({ items }: { items: Items }) {
  const pathname = usePathname();
  return <NavList items={items} pathname={pathname} />;
}

/** Same links without active state, used while the URL-aware version streams in. */
export function NavLinksFallback({ items }: { items: Items }) {
  return <NavList items={items} pathname={null} />;
}

function NavList({ items, pathname }: { items: Items; pathname: string | null }) {
  return (
    <nav aria-label="App" className="flex items-center gap-1">
      {items.map((item) => {
        const active =
          pathname !== null && (pathname === item.href || pathname.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-2 text-sm transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
              active
                ? "bg-muted font-medium text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

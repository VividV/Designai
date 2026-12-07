import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { NavLinks, NavLinksFallback } from "@/components/app/nav-links";
import { UserMenu } from "@/components/app/user-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser, getProfile } from "@/lib/auth/session";
import { routes } from "@/lib/routes";

const NAV = [
  { href: routes.dashboard, label: "Dashboard" },
  { href: routes.projects, label: "Projects" },
  { href: routes.library, label: "Library" },
  { href: routes.settings, label: "Settings" },
] as const;

async function CurrentUserMenu() {
  const user = await getCurrentUser();
  if (!user) return null;
  const profile = await getProfile(user.id);
  return <UserMenu name={profile?.display_name ?? null} email={user.email} />;
}

export function AppHeader({ showNav = true }: { showNav?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex items-center gap-6">
          <Logo href={routes.dashboard} />
          {showNav && (
            <div className="hidden sm:block">
              <Suspense fallback={<NavLinksFallback items={NAV} />}>
                <NavLinks items={NAV} />
              </Suspense>
            </div>
          )}
        </div>
        <Suspense fallback={<Skeleton className="size-9 rounded-full" />}>
          <CurrentUserMenu />
        </Suspense>
      </div>
      {showNav && (
        <div className="border-t px-3 py-1.5 sm:hidden">
          <Suspense fallback={<NavLinksFallback items={NAV} />}>
            <NavLinks items={NAV} />
          </Suspense>
        </div>
      )}
    </header>
  );
}

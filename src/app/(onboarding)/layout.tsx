import { AppHeader } from "@/components/app/app-header";

export default function OnboardingLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <AppHeader showNav={false} />
      <main id="main" className="flex-1">
        {children}
      </main>
    </>
  );
}

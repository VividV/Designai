import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/layout/container";
import { siteConfig } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="border-t bg-subtle">
      <Container className="flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Logo />
          <p className="text-sm text-muted-foreground">{siteConfig.tagline}</p>
        </div>
        <div className="space-y-1 text-sm text-muted-foreground sm:text-right">
          <p>
            Adobe and Illustrator are trademarks of Adobe Inc. {siteConfig.name} is an independent
            learning tool and is not affiliated with Adobe.
          </p>
          <p>
            Your uploads stay private and are never used to train AI models without your consent.
          </p>
        </div>
      </Container>
    </footer>
  );
}

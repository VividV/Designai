import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  Camera,
  Check,
  Eye,
  Keyboard,
  Layers,
  LifeBuoy,
  MapPin,
  MessageCircleQuestion,
  ScanSearch,
  SlidersHorizontal,
  Target,
  TriangleAlert,
  Upload,
  Wrench,
} from "lucide-react";

import { Container } from "@/components/layout/container";
import { WorkspacePreview } from "@/components/marketing/workspace-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { routes, siteConfig } from "@/lib/site";

const howItWorks = [
  {
    icon: Upload,
    title: "Upload a design you admire",
    body: "A logo, a flower, a pattern, a poster — and tell us what you want to recreate.",
  },
  {
    icon: ScanSearch,
    title: "Review the breakdown",
    body: "See the shapes, colours, type and techniques we found. Correct anything we got wrong, and see what we are unsure about.",
  },
  {
    icon: BookOpenCheck,
    title: "Follow it step by step",
    body: "A beginner tutorial built around the simplest workflow, with a visual for every step.",
  },
  {
    icon: Camera,
    title: "Get feedback as you go",
    body: "Ask the tutor anything, or upload a screenshot of your artboard and learn what to fix next.",
  },
];

const stepAnatomy = [
  { icon: Wrench, label: "The exact tool to use" },
  { icon: MapPin, label: "Where to find it in the toolbar" },
  { icon: Keyboard, label: "Its keyboard shortcut" },
  { icon: SlidersHorizontal, label: "The settings to enter" },
  { icon: Eye, label: "A diagram of what you should see" },
  { icon: Target, label: "How to know the step is done" },
  { icon: TriangleAlert, label: "Mistakes beginners usually make" },
  { icon: LifeBuoy, label: "What to do if it looks wrong" },
];

const plans = [
  {
    name: "Free Explorer",
    summary: "Try the full learning flow on a few designs.",
    features: [
      "A limited number of tutorial generations each month",
      "Step-by-step tutorials with visual demonstrations",
      "AI tutor questions with a monthly allowance",
      "Progress saved across devices",
    ],
    cta: "Start for free",
  },
  {
    name: "DesignTutor Pro",
    summary: "For learners building real skills every week.",
    features: [
      "Many more tutorial generations",
      "Higher AI tutor and screenshot feedback allowance",
      "PDF export of every tutorial",
      "Priority generation",
    ],
    cta: "Start free, upgrade anytime",
    highlighted: true,
  },
];

const faqs = [
  {
    q: "I have never opened Illustrator. Is this for me?",
    a: "Yes. DesignTutor assumes no prior knowledge. Every step names the tool, shows where it lives, explains why you are using it and what the result should look like. If something is unclear, ask the tutor to explain it more simply.",
  },
  {
    q: "Does it just generate the artwork for me?",
    a: "No. The goal is that you can design it yourself. You get a construction plan and instructions — you do the drawing, and you get feedback on your own work.",
  },
  {
    q: "What can I upload?",
    a: "JPG, PNG, WEBP, SVG or PDF files up to 15 MB. You can add extra reference images and crop or rotate them before analysis.",
  },
  {
    q: "What happens to my uploads?",
    a: "They are stored privately and only you can access them. We never use your designs to train AI models without your explicit consent, and you can delete your data at any time.",
  },
  {
    q: "Which versions of Illustrator are supported?",
    a: "Tutorials are written for recent versions of Adobe Illustrator on Windows and macOS, and tell you when a tool or menu differs between versions.",
  },
];

export default function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="bg-artboard pointer-events-none absolute inset-x-0 top-0 h-[560px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
        />
        <Container className="relative grid items-center gap-14 pt-16 pb-20 lg:grid-cols-[1fr_1.15fr] lg:pt-24">
          <div className="animate-fade-up space-y-7">
            <Badge variant="brand" className="px-3 py-1">
              For complete beginners · Adobe Illustrator
            </Badge>
            <h1 className="font-display text-5xl leading-[1.02] font-normal sm:text-6xl lg:text-[4.25rem]">
              See a design you love.{" "}
              <em className="text-brand-strong">Learn to make it yourself.</em>
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
              Upload any design and DesignTutor breaks it down into a clear, step-by-step
              Illustrator tutorial — the right tools, where to find them, the shortcuts, and a
              visual for every step. {siteConfig.tagline}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href={routes.register}>
                  Start learning free <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="#how-it-works">See how it works</Link>
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              No card required. Your uploads stay private.
            </p>
          </div>
          <WorkspacePreview className="animate-fade-up [animation-delay:120ms]" />
        </Container>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-20 border-t bg-card py-20 sm:py-24">
        <Container>
          <div className="mb-12 max-w-2xl space-y-3">
            <p className="text-sm font-medium text-brand-strong">How it works</p>
            <h2 className="font-display text-4xl sm:text-5xl">
              From inspiration to your own artwork
            </h2>
          </div>
          <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {howItWorks.map((item, i) => (
              <li key={item.title} className="relative rounded-2xl border bg-background p-6">
                <div className="mb-5 flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                    <item.icon className="size-5" />
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
                </div>
                <h3 className="mb-2 font-semibold">{item.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* Anatomy of a step */}
      <section id="what-you-learn" className="scroll-mt-20 py-20 sm:py-24">
        <Container className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div className="space-y-5">
            <p className="text-sm font-medium text-brand-strong">What you learn</p>
            <h2 className="font-display text-4xl sm:text-5xl">
              Every step teaches, not just tells
            </h2>
            <p className="max-w-lg leading-relaxed text-muted-foreground">
              Tutorials are planned like a teacher would: build the simplest shapes first, combine
              them, then add colour and detail. Each step explains why — so the next design is
              easier, and the one after that you can do on your own.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {["Pen", "Shape Builder", "Pathfinder", "Rotate", "Gradient", "Clipping Mask"].map(
                (tool) => (
                  <Badge key={tool} variant="outline" className="bg-card px-3 py-1">
                    {tool}
                  </Badge>
                ),
              )}
            </div>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {stepAnatomy.map((item) => (
              <li
                key={item.label}
                className="flex items-center gap-3 rounded-xl border bg-card px-4 py-3.5 text-sm shadow-soft"
              >
                <item.icon className="size-4 shrink-0 text-brand-strong" />
                {item.label}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Tutor */}
      <section className="border-y bg-primary py-20 text-primary-foreground sm:py-24">
        <Container className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div className="space-y-5">
            <MessageCircleQuestion className="size-8 text-brand" />
            <h2 className="font-display text-4xl sm:text-5xl">
              A tutor that knows exactly where you are
            </h2>
            <p className="max-w-lg leading-relaxed text-primary-foreground/75">
              The tutor sees your original design, the tutorial, the step you are on and your
              earlier questions — so answers are about your project, not generic advice.
            </p>
          </div>
          <ul className="space-y-3">
            {[
              "Explain this step more simply.",
              "Where do I find this tool?",
              "My design looks different — what did I do wrong?",
              "Is there an easier way to do this?",
            ].map((q) => (
              <li
                key={q}
                className="rounded-2xl border border-primary-foreground/15 bg-primary-foreground/5 px-5 py-4 text-[15px]"
              >
                “{q}”
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Plans */}
      <section id="plans" className="scroll-mt-20 py-20 sm:py-24">
        <Container>
          <div className="mx-auto mb-12 max-w-2xl space-y-3 text-center">
            <p className="text-sm font-medium text-brand-strong">Plans</p>
            <h2 className="font-display text-4xl sm:text-5xl">
              Start free. Upgrade when you’re ready.
            </h2>
            <p className="text-muted-foreground">
              Current prices and allowances are shown in your account before you pay. Payments are
              processed securely by Paystack.
            </p>
          </div>
          <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-2">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={
                  plan.highlighted
                    ? "rounded-2xl border-2 border-brand bg-card p-7 shadow-lifted"
                    : "rounded-2xl border bg-card p-7 shadow-soft"
                }
              >
                <div className="mb-1 flex items-center justify-between">
                  <h3 className="text-lg font-semibold">{plan.name}</h3>
                  {plan.highlighted && <Badge variant="brand">Most popular</Badge>}
                </div>
                <p className="mb-6 text-sm text-muted-foreground">{plan.summary}</p>
                <ul className="mb-7 space-y-2.5">
                  {plan.features.map((f) => (
                    <li key={f} className="flex gap-2.5 text-sm">
                      <Check className="mt-0.5 size-4 shrink-0 text-success" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Button
                  asChild
                  className="w-full"
                  variant={plan.highlighted ? "default" : "outline"}
                >
                  <Link href={routes.register}>{plan.cta}</Link>
                </Button>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 border-t bg-card py-20 sm:py-24">
        <Container className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
          <div className="space-y-3">
            <p className="text-sm font-medium text-brand-strong">FAQ</p>
            <h2 className="font-display text-4xl sm:text-5xl">Questions, answered</h2>
          </div>
          <div className="divide-y rounded-2xl border bg-background">
            {faqs.map((item) => (
              <details
                key={item.q}
                className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-md font-medium focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
                  {item.q}
                  <span
                    aria-hidden="true"
                    className="text-xl leading-none text-muted-foreground transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 leading-relaxed text-muted-foreground">{item.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      {/* Final CTA */}
      <section className="py-20 sm:py-28">
        <Container className="flex flex-col items-center gap-6 text-center">
          <Layers className="size-8 text-brand-strong" />
          <h2 className="max-w-2xl font-display text-4xl sm:text-5xl">
            Your first design is one upload away.
          </h2>
          <Button asChild size="lg">
            <Link href={routes.register}>
              Create your free account <ArrowRight />
            </Link>
          </Button>
        </Container>
      </section>
    </>
  );
}

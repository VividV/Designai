# DesignTutor AI

> Learn to design. One step at a time.

Upload a design you admire and get a beginner-friendly, step-by-step Adobe Illustrator tutorial —
tools, locations, shortcuts, settings, visual demonstrations, an AI tutor and screenshot feedback.

## Quick start

```bash
npm install
cp .env.example .env.local   # all integrations optional in development
npm run dev                  # http://localhost:3000
```

## Scripts

| Script           | Purpose                              |
| ---------------- | ------------------------------------ |
| `npm run dev`    | Development server                   |
| `npm run build`  | Production build                     |
| `npm run check`  | Typecheck + lint + unit tests        |
| `npm test`       | Vitest unit tests                    |
| `npm run format` | Prettier (with Tailwind class order) |

`GET /api/health` reports which integrations are configured, without revealing secrets.

## Docs

- [Roadmap](docs/ROADMAP.md): 14 phases and current status
- [Architecture decisions](docs/ARCHITECTURE.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Supabase setup](docs/SUPABASE_SETUP.md)

## Stack

Next.js 16 (App Router, TypeScript) · Tailwind CSS v4 · shadcn/ui (Radix) · Supabase · Claude
(multimodal) · Sharp · Paystack · Sentry · Vercel

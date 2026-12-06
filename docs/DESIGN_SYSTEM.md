# Design system

**Feel:** a professional design tool crossed with a calm learning platform. Warm off-white
surfaces, near-black ink, one coral accent used sparingly.

## Typography

| Role            | Font             | Usage                                                        |
| --------------- | ---------------- | ------------------------------------------------------------ |
| Display         | Instrument Serif | Marketing headlines and celebratory moments (`font-display`) |
| UI / body       | Geist Sans       | Everything else                                              |
| Code / shortcut | Geist Mono       | `<Kbd>`, numeric labels                                      |

In-app headings use Geist semibold with `tracking-tight`; reserve the serif for large moments.

## Colour tokens (`src/app/globals.css`)

- Surfaces: `background`, `card`, `subtle`, `muted`, `canvas` (illustration artboards).
- Ink: `foreground`, `muted-foreground`.
- Actions: `primary` (ink buttons), `secondary`, `accent` (soft coral fill + `accent-foreground`).
- Brand: `brand` (fills: progress, focus ring, highlights), `brand-strong` (coral **text** on light
  backgrounds, which passes AA).
- Status: `success`, `warning`, `destructive`, `info`, each with a `-soft` background.

Rules: never put body text in `brand` (use `brand-strong`); no decorative gradients; one accent per view.

## Components (`src/components/ui`)

alert · avatar · badge · button · card · dialog · dropdown-menu · input · kbd · label · progress ·
separator · skeleton · sonner (toasts) · tabs · textarea · tooltip

Button variants: `default` (ink), `brand`, `outline`, `secondary`, `ghost`, `link`, `destructive`.
Badge variants add `brand`, `success`, `warning`, `info`.

## Patterns

- `.bg-artboard`: dotted canvas for diagrams and empty states.
- `<Kbd keys={["Ctrl","D"]} />` for every shortcut. It carries an accessible label.
- Motion: `animate-fade-up` for entrances only; everything respects `prefers-reduced-motion`.
- Focus: 3px `ring` at 50% on every interactive element.
- Layout: `Container` (max-w-6xl). Workspace screens will use full-width 3-pane grids.

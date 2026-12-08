/**
 * Detect keyboard-shortcut claims in generated text — "Rectangle Tool (M)",
 * "Group (Cmd+G)" — and compare them with the knowledge base, so a tutorial
 * never teaches a wrong shortcut. Text in brackets that doesn't look like a
 * shortcut ("(the square one)") is ignored.
 */
import { listTools, type Keys } from "./knowledge";
import type { IllustratorTool } from "./schema";

const MODIFIERS: Record<string, string> = {
  ctrl: "ctrl",
  control: "ctrl",
  cmd: "cmd",
  command: "cmd",
  "⌘": "cmd",
  shift: "shift",
  "⇧": "shift",
  alt: "alt",
  option: "alt",
  opt: "alt",
  "⌥": "alt",
};

/** "Shift + Cmd + G" → "cmd+g+shift" (order-insensitive); null if not shortcut-like. */
export function normaliseShortcut(raw: string): string | null {
  const spaced = raw.replace(/[⌘⇧⌥]/g, (m) => ` ${m} `).trim();
  if (!spaced || spaced.length > 30) return null;
  const tokens = spaced
    .split(/\s*\+\s*|\s+/)
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  if (tokens.length === 0 || tokens.length > 4) return null;
  const out: string[] = [];
  for (const t of tokens) {
    if (MODIFIERS[t]) out.push(MODIFIERS[t]);
    else if (/^f\d{1,2}$/.test(t) || /^[a-z0-9=\-[\]\\;',./`]$/.test(t)) out.push(t);
    else return null;
  }
  // A lone modifier isn't a shortcut claim.
  if (out.every((t) => Object.values(MODIFIERS).includes(t))) return null;
  return [...new Set(out)].sort().join("+");
}

const keysOf = (keys: Keys | null) => (keys ? normaliseShortcut(keys.join("+")) : null);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

type Pattern = { tool: IllustratorTool; regex: RegExp };
let patterns: Pattern[] | null = null;

function toolPatterns(): Pattern[] {
  patterns ??= listTools().map((tool) => {
    const names = new Set([
      tool.name,
      tool.name.replace(/\s+(Tool|Panel)$/i, ""),
      ...tool.aliases.filter((a) => a.length >= 4),
    ]);
    const alternatives = [...names]
      .filter((n) => n.length >= 3)
      .sort((a, b) => b.length - a.length)
      .map(escape)
      .join("|");
    return {
      tool,
      regex: new RegExp(
        `\\b(?:${alternatives})(?:\\s+(?:tool|panel))?\\s*\\(([^)]{1,40})\\)`,
        "gi",
      ),
    };
  });
  return patterns;
}

export type ShortcutClaimProblem = { toolSlug: string; claimed: string; message: string };

/** Shortcut claims in `text` that disagree with the knowledge base. */
export function checkShortcutClaims(text: string): ShortcutClaimProblem[] {
  // Several names can end at the same bracket ("Direct Selection (A)" also
  // contains "Selection (A)"); the longest, earliest-starting name wins.
  const byBracket = new Map<number, { start: number; tool: IllustratorTool; inside: string }>();
  for (const { tool, regex } of toolPatterns()) {
    regex.lastIndex = 0;
    for (const match of text.matchAll(regex)) {
      const bracket = match.index + match[0].length;
      const current = byBracket.get(bracket);
      if (!current || match.index < current.start) {
        byBracket.set(bracket, { start: match.index, tool, inside: match[1]! });
      }
    }
  }

  const problems: ShortcutClaimProblem[] = [];
  const inOrder = [...byBracket.entries()].sort(([a], [b]) => a - b).map(([, m]) => m);
  for (const { tool, inside } of inOrder) {
    const claims = inside
      .split(/\s*(?:\/|\bor\b|,)\s*/i)
      .map((c) => ({
        raw: c.trim(),
        norm: normaliseShortcut(c.replace(/^(?:mac|win|windows)\s*:?\s*/i, "")),
      }))
      .filter((c) => c.norm !== null);
    // No shortcut-like text in the brackets, e.g. "(the square one)".
    const valid = [keysOf(tool.shortcut.windows), keysOf(tool.shortcut.mac)].filter(Boolean);
    for (const claim of claims) {
      if (valid.includes(claim.norm)) continue;
      problems.push({
        toolSlug: tool.slug,
        claimed: claim.raw,
        message: valid.length
          ? `${tool.name}'s shortcut is not "${claim.raw}"`
          : `${tool.name} has no default shortcut, but the text says "${claim.raw}"`,
      });
    }
  }
  return problems;
}

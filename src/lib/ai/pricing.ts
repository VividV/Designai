/**
 * Per-million-token list prices (USD) used to *estimate* cost for usage
 * records. Estimates only — the invoice is the source of truth. Unknown
 * models yield null rather than a guess.
 */
type Price = { input: number; output: number; cacheWrite: number; cacheRead: number };

const p = (input: number, output: number, cacheRead: number): Price => ({
  input,
  output,
  cacheWrite: input * 1.25,
  cacheRead,
});

export const MODEL_PRICING: Record<string, Price> = {
  "claude-opus-5-5": p(4, 20, 0.2),
  "claude-opus-5": p(5, 25, 0.5),
  "claude-opus-4-8": p(5, 25, 0.5),
  "claude-opus-4-7": p(5, 25, 0.5),
  "claude-sonnet-5-5": p(2, 10, 0.1),
  "claude-sonnet-5": p(2, 10, 0.2),
  "claude-haiku-5-5": p(0.1, 0.5, 0.01),
};

export type TokenUsage = {
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheWriteTokens: number;
  cacheReadTokens: number;
};

export function estimateCostUsd(parts: readonly TokenUsage[]): number | null {
  let total = 0;
  for (const u of parts) {
    const price = MODEL_PRICING[u.model];
    if (!price) return null;
    total +=
      (u.inputTokens * price.input +
        u.outputTokens * price.output +
        u.cacheWriteTokens * price.cacheWrite +
        u.cacheReadTokens * price.cacheRead) /
      1_000_000;
  }
  return Math.round(total * 1_000_000) / 1_000_000;
}

export function sumUsage(parts: readonly TokenUsage[]) {
  return parts.reduce(
    (acc, u) => ({
      inputTokens: acc.inputTokens + u.inputTokens + u.cacheWriteTokens + u.cacheReadTokens,
      outputTokens: acc.outputTokens + u.outputTokens,
    }),
    { inputTokens: 0, outputTokens: 0 },
  );
}

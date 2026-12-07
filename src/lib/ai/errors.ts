import type { TokenUsage } from "./pricing";

/**
 * Errors from AI services. `message` is always safe to show learners; the
 * technical detail goes to `cause` and server logs only.
 */
export type AiErrorCode =
  | "not_configured"
  | "refused"
  | "invalid_output"
  | "truncated"
  | "rate_limited"
  | "overloaded"
  | "unavailable"
  | "bad_input";

export class AiError extends Error {
  /** Tokens already billed before the failure (e.g. output that failed validation). */
  public readonly usage: TokenUsage[];

  constructor(
    public readonly code: AiErrorCode,
    message: string,
    public readonly retryable: boolean,
    options?: { cause?: unknown; usage?: TokenUsage[] },
  ) {
    super(message, { cause: options?.cause });
    this.name = "AiError";
    this.usage = options?.usage ?? [];
  }
}

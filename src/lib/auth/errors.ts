/**
 * Map Supabase Auth errors to friendly, non-enumerating messages.
 * Never reveal whether an email address is registered.
 */
export function friendlyAuthError(error: {
  code?: string;
  message?: string;
  status?: number;
}): string {
  const code = error.code ?? "";
  const message = (error.message ?? "").toLowerCase();

  if (code === "invalid_credentials" || message.includes("invalid login credentials")) {
    return "That email and password don’t match. Check them and try again.";
  }
  if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
    return "Please confirm your email first — we sent you a link when you signed up.";
  }
  if (code === "weak_password") {
    return "That password is too easy to guess. Try a longer one with letters and numbers.";
  }
  if (code === "same_password") {
    return "Your new password must be different from your current one.";
  }
  if (
    code === "over_request_rate_limit" ||
    code === "over_email_send_rate_limit" ||
    error.status === 429
  ) {
    return "Too many attempts. Please wait a minute and try again.";
  }
  if (code === "user_already_exists" || code === "email_exists") {
    // Treated as success by the sign-up action to avoid account enumeration.
    return "If that email can be registered, we’ve sent a confirmation link.";
  }
  if (code === "session_not_found" || code === "refresh_token_not_found") {
    return "Your session has expired. Please sign in again.";
  }
  return "Something went wrong. Please try again.";
}

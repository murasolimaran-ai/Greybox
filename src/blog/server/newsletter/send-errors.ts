export type SendError = { name?: string; message?: string; statusCode?: number | null } | null;

/**
 * retry: try the same group again with the same key.
 * quota: wait for the next day. hold: nothing was accepted, pause for the admin.
 * unknown: it may already have been sent, so never resend.
 */
export function classifySendError(error: SendError) {
  const code = error?.name ?? "unexpected_response";
  const message = error?.message ?? "The email service gave an unexpected answer.";
  const status = error?.statusCode ?? 0;

  let kind: "retry" | "quota" | "hold" | "unknown" = "retry";
  if (code === "daily_quota_exceeded" || code === "monthly_quota_exceeded") kind = "quota";
  else if (code === "invalid_idempotent_request") kind = "unknown";
  else if (code === "concurrent_idempotent_requests" || status === 429) kind = "retry";
  else if (status >= 400 && status < 500) kind = "hold";
  return { kind, code, message };
}

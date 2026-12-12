import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { adminCall, type AdminFunction } from "@/admin/server/admin.functions";
import { forgetAdmin } from "@/admin/session";

export async function callAdmin<T = unknown>(
  fn: AdminFunction,
  args: Record<string, unknown> = {},
): Promise<T> {
  try {
    return JSON.parse(await adminCall({ data: { fn, args: JSON.stringify(args) } })) as T;
  } catch (error) {
    // The session ended: the remembered "signed in" answer is no longer true.
    if (error instanceof Error && /log in again|not authori[sz]ed/i.test(error.message)) {
      forgetAdmin();
    }
    throw error;
  }
}

export function useAdmin<T>(
  fn: AdminFunction,
  args: Record<string, unknown> = {},
  options: { gcTime?: number; enabled?: boolean; staleTime?: number } = {},
) {
  return useQuery({
    queryKey: ["admin", fn, args],
    queryFn: () => callAdmin<T>(fn, args),
    // One quiet retry, because a single dropped request should not leave an error on screen.
    retry: 1,
    retryDelay: 500,
    // Coming back to a page shows what it had at once and refreshes after 20 seconds.
    // Saving invalidates these, so edited data is never shown stale.
    staleTime: 20_000,
    // A new page of a list keeps the old one visible meanwhile.
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
    ...options,
  });
}

export function errorText(error: unknown): string {
  if (!(error instanceof Error)) return "Something went wrong.";
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(error.message)) {
    return "The connection dropped. Check your internet and try again.";
  }
  // Validation errors arrive as a JSON list of issues.
  try {
    const issues = JSON.parse(error.message) as { message: string }[];
    return issues.map((i) => i.message).join(". ");
  } catch {
    return error.message;
  }
}

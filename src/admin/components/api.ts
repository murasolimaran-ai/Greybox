import { useQuery } from "@tanstack/react-query";

import { adminCall, type AdminFunction } from "@/admin/server/admin.functions";

export async function callAdmin<T = unknown>(
  fn: AdminFunction,
  args: Record<string, unknown> = {},
): Promise<T> {
  return JSON.parse(await adminCall({ data: { fn, args: JSON.stringify(args) } })) as T;
}

export function useAdmin<T>(
  fn: AdminFunction,
  args: Record<string, unknown> = {},
  options: { gcTime?: number; enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: ["admin", fn, args],
    queryFn: () => callAdmin<T>(fn, args),
    retry: false,
    refetchOnWindowFocus: false,
    ...options,
  });
}

export function errorText(error: unknown): string {
  if (!(error instanceof Error)) return "Something went wrong.";
  // Validation errors arrive as a JSON list of issues.
  try {
    const issues = JSON.parse(error.message) as { message: string }[];
    return issues.map((i) => i.message).join(". ");
  } catch {
    return error.message;
  }
}

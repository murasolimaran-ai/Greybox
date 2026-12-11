import { sessionClient } from "@/blog/server/supabase.server";

/** Calls a database function as the signed-in admin. */
export async function runAdmin(fn: string, args: Record<string, unknown>) {
  const session = sessionClient();
  const { data: claims } = await session.auth.getClaims();
  if (!claims?.claims) throw new Error("Your session has ended. Please log in again.");
  const { data, error } = await session.rpc(fn, args);
  if (error) {
    // Messages raised by our own functions are safe to show; hide the rest.
    if (error.code === "P0001" || error.code === "42501") throw new Error(error.message);
    if (error.code === "23505") throw new Error("That name or URL slug is already used.");
    console.error(`[admin] ${fn}: ${error.code} ${error.message}`);
    throw new Error("The database rejected the request. Check the values and try again.");
  }
  return JSON.stringify(data ?? null);
}

import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { getCookies, setCookie, setResponseHeader } from "@tanstack/react-start/server";

import { SUPABASE_KEY, SUPABASE_URL } from "@/blog/config/env";
import { serverEnv } from "./env.server";

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

/** Visitor client: publishable key, no cookies, limited by row level security. */
export const publicClient = () =>
  createClient(SUPABASE_URL, SUPABASE_KEY, {
    ...noSession,
    // A page never waits for ever on a database that does not answer.
    global: {
      fetch: (input, init) =>
        fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(8000) }),
    },
  });

/** Privileged client. Returns null until SUPABASE_SECRET_KEY is set. */
export function secretClient() {
  const key = serverEnv("SUPABASE_SECRET_KEY");
  return SUPABASE_URL && key ? createClient(SUPABASE_URL, key, noSession) : null;
}

/** Client for the signed-in admin, using the session cookies of this request. */
export function sessionClient() {
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => Object.entries(getCookies()).map(([name, value]) => ({ name, value })),
      setAll: (cookies) => {
        for (const { name, value, options } of cookies) {
          setCookie(name, value, options as Parameters<typeof setCookie>[2]);
        }
        setResponseHeader("cache-control", "private, no-store");
      },
    },
  });
}

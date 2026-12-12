import { getAdminState, type AdminState } from "@/admin/server/auth.functions";

/**
 * The signed-in check is a server round trip. Asking on every click made each
 * page wait for it, so the answer is kept for a few minutes in this browser tab.
 * The server and the database still check every request on their own.
 */
const FRESH = 60_000;
const KEEP = 5 * 60_000;

let known: { at: number; state: AdminState } | null = null;
let asking: Promise<AdminState | null> | null = null;

export const forgetAdmin = () => {
  known = null;
};

export function adminHome(state: AdminState): "/admin" | "/admin/login" | "/admin/register" {
  return state.problem ? "/admin" : state.exists ? "/admin/login" : "/admin/register";
}

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Two tries, because one slow or dropped request is common. null means it could not be checked. */
async function ask(): Promise<AdminState | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const state = await getAdminState();
      if (!state.unavailable) return state;
    } catch {
      // try again
    }
    if (attempt === 0) await pause(400);
  }
  return null;
}

async function refresh(): Promise<AdminState | null> {
  asking ??= ask().finally(() => {
    asking = null;
  });
  const state = await asking;
  if (state?.signedIn) known = { at: Date.now(), state };
  else if (state) known = null;
  return state;
}

export async function checkAdmin(): Promise<AdminState> {
  // The server renders nothing for these pages, but never share an answer between visitors.
  if (typeof window === "undefined") {
    const state = await getAdminState();
    if (state.unavailable) throw new Error("The sign-in check is not available. Try again.");
    return state;
  }
  const age = known ? Date.now() - known.at : Infinity;
  if (known && age < KEEP) {
    if (age >= FRESH) {
      // Quietly confirm; only a definite "signed out" moves the page.
      void refresh().then((state) => {
        if (state && !state.signedIn) window.location.assign(adminHome(state));
      });
    }
    return known.state;
  }
  const state = await refresh();
  if (!state) {
    throw new Error("We could not check your sign-in. Check your connection and try again.");
  }
  return state;
}

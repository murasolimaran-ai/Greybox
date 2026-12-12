import { createHash, timingSafeEqual } from "node:crypto";

import { createServerFn } from "@tanstack/react-start";
import { getRequestIP } from "@tanstack/react-start/server";
import { z } from "zod";

import { isConfigured } from "@/blog/config/env";
import { serverEnv } from "@/blog/server/env.server";
import { publicClient, secretClient, sessionClient } from "@/blog/server/supabase.server";
import { passwordSchema, registerSchema, userIdSchema } from "./auth.schema";

// Supabase Auth needs an email address. This one is never sent anything.
const emailFor = (userId: string) => `${userId}@id.greybox.company`;
const digest = (value: string) => createHash("sha256").update(value).digest();

type Secret = NonNullable<ReturnType<typeof secretClient>>;

async function withinLimit(secret: Secret | null, key: string, max: number, seconds: number) {
  if (!secret) return true; // Supabase Auth still applies its own limits.
  const { data } = await secret.rpc("hit_rate_limit", {
    p_key: key,
    p_max: max,
    p_window_seconds: seconds,
  });
  return data !== false;
}

const clientAddress = () =>
  digest(getRequestIP({ xForwardedFor: true }) ?? "unknown")
    .toString("hex")
    .slice(0, 32);

export type AdminState = {
  /** Why the admin area cannot be used yet. */
  problem: string | null;
  exists: boolean;
  signedIn: boolean;
  needsCode: boolean;
  name: string;
  /** False until likes and views can be recorded. */
  tracking: boolean;
  /** The check itself failed (network, database). This is not the same as signed out. */
  unavailable: boolean;
};

export const getAdminState = createServerFn({ method: "GET" }).handler(
  async (): Promise<AdminState> => {
    const state: AdminState = {
      problem: null,
      exists: true,
      signedIn: false,
      needsCode: false,
      name: "",
      tracking: false,
      unavailable: false,
    };
    if (!isConfigured) {
      return {
        ...state,
        problem: "Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local.",
      };
    }
    const secret = secretClient();
    state.tracking = Boolean(secret && serverEnv("VISITOR_HASH_SALT"));

    const session = sessionClient();
    const { data: claims, error: claimsError } = await session.auth.getClaims();
    // A broken connection is not a missing session: do not send the admin to the login page.
    if (
      !claims?.claims &&
      claimsError &&
      /fetch|network|timeout|5\d\d/i.test(
        `${claimsError.name} ${claimsError.message} ${claimsError.status ?? ""}`,
      )
    ) {
      return { ...state, unavailable: true };
    }
    if (claims?.claims) {
      const { data: me, error: meError } = await session.rpc("admin_me");
      if (me) {
        state.signedIn = true;
        state.name = (me as { name: string }).name;
        return state;
      }
      if (meError) return { ...state, unavailable: true };
      const { data: level } = await session.auth.mfa.getAuthenticatorAssuranceLevel();
      state.needsCode = level?.currentLevel === "aal1" && level.nextLevel === "aal2";
    }

    if (!secret) {
      return {
        ...state,
        problem: "Add SUPABASE_SECRET_KEY to .env.local, then restart the server.",
      };
    }
    const { data: exists, error } = await secret.rpc("admin_exists");
    if (error) {
      console.error(`[admin] ${error.message}`);
      return {
        ...state,
        problem:
          "The database is not ready or the secret key is wrong. Run the files in supabase/migrations.",
      };
    }
    state.exists = exists === true;
    return state;
  },
);

export type AuthResult = { ok: true; needsCode?: boolean } | { ok: false; message: string };

async function signIn(userId: string, password: string): Promise<AuthResult> {
  const session = sessionClient();
  const { error } = await session.auth.signInWithPassword({
    email: emailFor(userId),
    password,
  });
  if (error) return { ok: false, message: "Wrong user ID or password." };

  const { data: level } = await session.auth.mfa.getAuthenticatorAssuranceLevel();
  if (level?.currentLevel === "aal1" && level.nextLevel === "aal2") {
    return { ok: true, needsCode: true };
  }
  const { data: me } = await session.rpc("admin_me");
  if (!me) {
    await session.auth.signOut({ scope: "local" });
    return { ok: false, message: "Wrong user ID or password." };
  }
  return { ok: true };
}

export const registerAdmin = createServerFn({ method: "POST" })
  .validator(registerSchema)
  .handler(async ({ data }): Promise<AuthResult> => {
    const secret = secretClient();
    const setupCode = serverEnv("ADMIN_SETUP_CODE");
    if (!secret || !setupCode) {
      return {
        ok: false,
        message: "Set SUPABASE_SECRET_KEY and ADMIN_SETUP_CODE on the server first.",
      };
    }
    if (!(await withinLimit(secret, `register:${clientAddress()}`, 8, 3600))) {
      return { ok: false, message: "Too many attempts. Try again in an hour." };
    }
    const { data: exists, error: lookup } = await secret.rpc("admin_exists");
    if (lookup) return { ok: false, message: "The database is not ready." };
    if (exists) return { ok: false, message: "Registration is closed. Please log in." };
    if (!timingSafeEqual(digest(data.setupCode), digest(setupCode))) {
      return { ok: false, message: "The setup code is not correct." };
    }

    const { data: created, error } = await secret.auth.admin.createUser({
      email: emailFor(data.userId),
      password: data.password,
      email_confirm: true,
    });
    if (error || !created.user) {
      return { ok: false, message: error?.message ?? "Could not create the account." };
    }
    const { error: profileError } = await secret.rpc("register_admin", {
      p_id: created.user.id,
      p_name: data.name,
      p_user_id: data.userId,
      p_mobile: data.mobile,
    });
    if (profileError) {
      await secret.auth.admin.deleteUser(created.user.id);
      return { ok: false, message: "Registration is closed or the details are not valid." };
    }
    await secret.rpc("log_event", {
      p_actor: created.user.id,
      p_action: "register",
      p_detail: data.userId,
    });
    return signIn(data.userId, data.password);
  });

export const loginAdmin = createServerFn({ method: "POST" })
  .validator(z.object({ userId: userIdSchema, password: z.string().min(1).max(72) }))
  .handler(async ({ data }): Promise<AuthResult> => {
    const secret = secretClient();
    const open =
      (await withinLimit(secret, `login:${clientAddress()}`, 10, 600)) &&
      (await withinLimit(secret, `login-user:${data.userId}`, 20, 600));
    if (!open) return { ok: false, message: "Too many attempts. Wait 10 minutes and try again." };

    const result = await signIn(data.userId, data.password);
    await secret?.rpc("log_event", {
      p_actor: null,
      p_action: result.ok ? "login" : "login failed",
      p_detail: data.userId,
    });
    return result;
  });

export const logoutAdmin = createServerFn({ method: "POST" })
  .validator(z.object({ everywhere: z.boolean() }))
  .handler(async ({ data }) => {
    await sessionClient().auth.signOut({ scope: data.everywhere ? "global" : "local" });
  });

export const changePassword = createServerFn({ method: "POST" })
  .validator(z.object({ current: z.string().min(1).max(72), password: passwordSchema }))
  .handler(async ({ data }): Promise<AuthResult> => {
    const session = sessionClient();
    const { data: me } = await session.rpc("admin_me");
    if (!me) return { ok: false, message: "Please log in again." };
    if (!(await withinLimit(secretClient(), `password:${clientAddress()}`, 8, 600))) {
      return { ok: false, message: "Too many attempts. Wait 10 minutes and try again." };
    }
    const check = publicClient();
    const { error: wrong } = await check.auth.signInWithPassword({
      email: emailFor((me as { userId: string }).userId),
      password: data.current,
    });
    if (wrong) return { ok: false, message: "The current password is not correct." };
    await check.auth.signOut({ scope: "local" });
    const { error } = await session.auth.updateUser({ password: data.password });
    return error ? { ok: false, message: error.message } : { ok: true };
  });

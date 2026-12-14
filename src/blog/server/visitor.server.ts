import { createHash, randomUUID } from "node:crypto";

import { getCookies, getRequestIP, setCookie } from "@tanstack/react-start/server";

import { serverEnv } from "./env.server";
import { secretClient } from "./supabase.server";

const sha = (value: string) => createHash("sha256").update(value).digest("hex");

/** The visitor's address as a salted hash, only for rate limits. Sets no cookie. */
export function requester() {
  const client = secretClient();
  const salt = serverEnv("VISITOR_HASH_SALT");
  if (!client || !salt) return null;
  const address = getRequestIP({ xForwardedFor: true }) ?? "unknown";
  return { client, salt, ipHash: sha(salt + address).slice(0, 32) };
}

/** Anonymous reader id: a random cookie, stored only as a salted hash. */
export function reader() {
  const who = requester();
  if (!who) return null;
  const { client, salt, ipHash } = who;
  let id = getCookies()["gb_reader"];
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) {
    id = randomUUID();
    setCookie("gb_reader", id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env["NODE_ENV"] === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return { client, hash: sha(salt + id), ipHash };
}

export async function allowed(
  client: NonNullable<ReturnType<typeof secretClient>>,
  key: string,
  max: number,
  seconds: number,
) {
  const { data } = await client.rpc("hit_rate_limit", {
    p_key: key,
    p_max: max,
    p_window_seconds: seconds,
  });
  return data === true;
}

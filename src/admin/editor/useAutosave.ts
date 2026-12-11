import { useBlocker } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";

import { errorText } from "@/admin/components/api";
import type { Saved } from "@/admin/server/admin.functions";

const PREFIX = "gb-draft:";
const IDLE_MS = 1500;
const MAX_WAIT_MS = 8000;
const TIMEOUT_MS = 30_000;
const RETRY_MS = [3000, 10_000, 30_000];

/**
 * A copy in this browser, for a closed tab or no internet. The database is the
 * real copy; this is removed as soon as the database has the same content.
 */
export type Backup<F> = { at: string; version: number; form: F };

export function readBackup<F>(id: string): Backup<F> | null {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + id) ?? "null") as Backup<F> | null;
  } catch {
    return null;
  }
}

export function dropBackup(id: string) {
  try {
    localStorage.removeItem(PREFIX + id);
  } catch {
    /* storage is switched off */
  }
}

/** Drafts that never reached the database, so no list from the server has them. */
export function unsentDrafts() {
  const found: { id: string; title: string; at: string }[] = [];
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(PREFIX)) continue;
      const id = key.slice(PREFIX.length);
      const copy = readBackup<{ title?: string }>(id);
      if (copy?.version === 0) found.push({ id, title: copy.form.title ?? "", at: copy.at });
    }
  } catch {
    /* storage is switched off */
  }
  return found;
}

export type SaveState = "idle" | "waiting" | "saving" | "saved" | "error" | "conflict";

type Options<F> = {
  id: string;
  start: F;
  /** Draft version in the database; 0 when it is not there yet. */
  version: number;
  savedAt: string | null;
  /** `start` came from the browser copy and still has to be sent. */
  unsent: boolean;
  /** Nothing is created in the database for an untouched form. */
  worthSaving: (form: F) => boolean;
  save: (form: F, meta: { version: number; session: string; seq: number }) => Promise<Saved>;
  onSaved: (saved: Saved, first: boolean) => void;
};

export function useAutosave<F extends object>(options: Options<F>) {
  const latest = useRef(options);
  latest.current = options;

  const [form, setForm] = useState(options.start);
  const [edits, setEdits] = useState(options.unsent ? 1 : 0);
  const [status, setStatus] = useState<{ state: SaveState; error: string; at: string | null }>({
    state: options.version ? "saved" : "idle",
    error: "",
    at: options.savedAt,
  });
  const ref = useRef({
    form: options.start,
    edits: options.unsent ? 1 : 0,
    sent: 0,
    version: options.version,
    seq: 0,
    session: "",
    running: null as Promise<void> | null,
    holds: new Set<Promise<unknown>>(),
    dirtySince: 0,
    failures: 0,
    conflict: false,
  });

  const pending = useCallback(() => {
    const s = ref.current;
    return s.sent < s.edits && (s.version > 0 || latest.current.worthSaving(s.form));
  }, []);

  const backup = useCallback(() => {
    if (!pending()) return;
    const copy: Backup<F> = {
      at: new Date().toISOString(),
      version: ref.current.version,
      form: ref.current.form,
    };
    try {
      localStorage.setItem(PREFIX + latest.current.id, JSON.stringify(copy));
    } catch {
      /* full or switched off: the database save still runs */
    }
  }, [pending]);

  const change = useCallback((patch: Partial<F> | ((form: F) => Partial<F>)) => {
    const s = ref.current;
    s.form = { ...s.form, ...(typeof patch === "function" ? patch(s.form) : patch) };
    s.edits += 1;
    s.dirtySince ||= Date.now();
    setForm(s.form);
    setEdits(s.edits);
    if (!s.conflict && (s.version > 0 || latest.current.worthSaving(s.form))) {
      setStatus((old) => ({ ...old, state: "waiting", error: "" }));
    }
  }, []);

  const send = useCallback(async () => {
    const s = ref.current;
    const sending = s.edits;
    const first = s.version === 0;
    s.session ||= crypto.randomUUID();
    s.seq += 1;
    setStatus((old) => ({ ...old, state: "saving", error: "" }));
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const saved = await Promise.race([
        latest.current.save(s.form, { version: s.version, session: s.session, seq: s.seq }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error("The server did not answer.")), TIMEOUT_MS);
        }),
      ]);
      s.version = saved.version;
      s.sent = sending;
      s.failures = 0;
      s.dirtySince = s.sent < s.edits ? Date.now() : 0;
      if (s.sent === s.edits) dropBackup(latest.current.id);
      else backup();
      setStatus({ state: s.sent < s.edits ? "waiting" : "saved", error: "", at: saved.savedAt });
      latest.current.onSaved(saved, first);
    } catch (e) {
      const text = errorText(e);
      s.conflict = /another tab|was deleted/.test(text);
      s.failures += 1;
      backup();
      setStatus((old) => ({ ...old, state: s.conflict ? "conflict" : "error", error: text }));
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }, [backup]);

  /** Sends everything typed so far. Rejects when it could not be stored. */
  const flush = useCallback(async () => {
    const s = ref.current;
    while (s.holds.size) await Promise.allSettled([...s.holds]);
    if (s.running) await s.running.catch(() => {});
    while (pending()) {
      if (s.conflict) throw new Error("This draft was changed somewhere else. Reload the page.");
      s.running ??= send().finally(() => {
        s.running = null;
      });
      await s.running;
    }
  }, [pending, send]);

  const flushQuietly = useCallback(() => void flush().catch(() => {}), [flush]);

  /** Work that will change the form, such as tags being created. */
  const hold = useCallback(<T>(work: Promise<T>): Promise<T> => {
    const { holds } = ref.current;
    holds.add(work);
    void work.catch(() => {}).finally(() => holds.delete(work));
    return work;
  }, []);

  // Shortly after the last change, and at least every few seconds while typing.
  useEffect(() => {
    if (!edits) return;
    const copy = setTimeout(backup, 300);
    const overdue = Date.now() - ref.current.dirtySince > MAX_WAIT_MS;
    const save = setTimeout(flushQuietly, overdue ? 0 : IDLE_MS);
    return () => {
      clearTimeout(copy);
      clearTimeout(save);
    };
  }, [edits, backup, flushQuietly]);

  useEffect(() => {
    if (status.state !== "error") return;
    const wait = RETRY_MS[Math.min(ref.current.failures, RETRY_MS.length) - 1] ?? RETRY_MS[0];
    const timer = setTimeout(flushQuietly, wait);
    return () => clearTimeout(timer);
  }, [status, flushQuietly]);

  useEffect(() => {
    const leaving = () => {
      backup();
      flushQuietly();
    };
    const hidden = () => document.visibilityState === "hidden" && leaving();
    const unload = (event: BeforeUnloadEvent) => {
      if (!pending()) return;
      leaving();
      event.preventDefault();
    };
    window.addEventListener("beforeunload", unload);
    window.addEventListener("pagehide", leaving);
    window.addEventListener("online", flushQuietly);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("beforeunload", unload);
      window.removeEventListener("pagehide", leaving);
      window.removeEventListener("online", flushQuietly);
      document.removeEventListener("visibilitychange", hidden);
      leaving();
    };
  }, [backup, flushQuietly, pending]);

  // Leaving for another admin page saves first.
  useBlocker({
    enableBeforeUnload: false,
    shouldBlockFn: async ({ current, next }) => {
      if (current.pathname === next.pathname) {
        flushQuietly();
        return false;
      }
      if (!pending() && !ref.current.holds.size) return false;
      backup();
      try {
        await flush();
        return false;
      } catch {
        return !window.confirm(
          "This draft is not saved to the server yet. A copy is kept in this browser. Leave anyway?",
        );
      }
    },
  });

  return { form, change, flush, flushQuietly, hold, status };
}

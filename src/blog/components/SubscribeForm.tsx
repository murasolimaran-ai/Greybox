import { useState, type FormEvent } from "react";

import { CONSENT } from "@/blog/config/consent";
import { subscribe } from "@/blog/server/public.functions";
import type { Language } from "@/blog/types";

type Source =
  | { type: "home" | "language" }
  | { type: "article"; translationId: string }
  | { type: "category"; categorySlug: string };

export function SubscribeForm({ lang, source }: { lang: Language; source: Source }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true);
    setMessage("");
    try {
      const result = await subscribe({
        data: {
          email: String(fields.get("email") ?? ""),
          name: String(fields.get("name") ?? ""),
          website: String(fields.get("website") ?? ""),
          lang,
          sourceType: source.type,
          translationId: source.type === "article" ? source.translationId : null,
          categorySlug: source.type === "category" ? source.categorySlug : null,
        },
      });
      setMessage(result.message);
      if (result.ok) form.reset();
    } catch {
      setMessage("Please enter a valid email address.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="gb-section gb-panel" aria-label="Subscribe">
      <h2 className="gb-h2">Get new articles</h2>
      <form onSubmit={submit} className="gb-subscribe">
        <input
          className="gb-input"
          name="name"
          maxLength={80}
          autoComplete="name"
          placeholder="Name (optional)"
          aria-label="Name (optional)"
        />
        <input
          className="gb-input"
          type="email"
          name="email"
          required
          maxLength={200}
          autoComplete="email"
          placeholder="you@example.com"
          aria-label="Email address"
        />
        <input className="gb-trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden />
        <button className="gb-button gb-button-primary" disabled={busy}>
          {busy ? "Sending…" : "Subscribe"}
        </button>
      </form>
      <p className="gb-meta" style={{ marginTop: 10 }}>
        {CONSENT.text}
      </p>
      <p role="status" style={{ marginTop: 8, fontWeight: 600 }}>
        {message}
      </p>
    </section>
  );
}

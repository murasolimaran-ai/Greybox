import { Mail } from "lucide-react";
import { useState, type FormEvent } from "react";

import { CONSENT } from "@/blog/config/consent";
import { subscribe } from "@/blog/server/public.functions";
import type { Language } from "@/blog/types";

type Source =
  | { type: "home" | "language" }
  | { type: "article"; translationId: string }
  | { type: "category"; categorySlug: string };

const TEXT = {
  en: {
    title: "Stay Updated with GreyBox Blog",
    lead: "Get the latest articles on AI, development and tutorials directly in your inbox.",
    name: "Name (optional)",
    email: "Enter your email address",
    send: "Subscribe",
  },
  tl: {
    title: "GreyBox Blog updates-a miss pannaadheenga",
    lead: "Pudhu AI, development, tutorial articles-a direct-a unga inbox-la vaangunga.",
    name: "Peyar (optional)",
    email: "Unga email address",
    send: "Subscribe",
  },
};

export function SubscribeForm({ lang, source }: { lang: Language; source: Source }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const text = TEXT[lang];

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
    <section className="gb-news gb-section" id="subscribe" aria-label="Subscribe">
      <span className="gb-news-icon">
        <Mail size={22} aria-hidden />
      </span>
      <div className="gb-news-text">
        <h2>{text.title}</h2>
        <p>{text.lead}</p>
      </div>
      <form onSubmit={submit} className="gb-subscribe">
        <input
          name="name"
          maxLength={80}
          autoComplete="name"
          placeholder={text.name}
          aria-label={text.name}
        />
        <input
          type="email"
          name="email"
          required
          maxLength={200}
          autoComplete="email"
          placeholder={text.email}
          aria-label={text.email}
        />
        <input className="gb-trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden />
        <button className="gb-button gb-button-primary" disabled={busy}>
          {busy ? "Sending…" : text.send}
        </button>
      </form>
      <p className="gb-news-small">{CONSENT.text}</p>
      <p role="status" className="gb-news-status">
        {message}
      </p>
    </section>
  );
}

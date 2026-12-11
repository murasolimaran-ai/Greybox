import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { AuthorBox, CardGrid, Meta, Thumb } from "@/blog/components/ArticleCard";
import { BlogLayout } from "@/blog/layouts/BlogLayout";
import { subscribe } from "@/blog/server/public.functions";
import type { Card, Home, Language } from "@/blog/types";

function Ranked({ title, cards }: { title: string; cards: Card[] }) {
  if (!cards.length) return null;
  return (
    <section className="gb-section">
      <h2 className="gb-h2">{title}</h2>
      <ol className="gb-ranked">
        {cards.map((card) => (
          <li key={card.id}>
            <div>
              <Link
                to={`/blog/${card.language}/$slug`}
                params={{ slug: card.slug }}
                style={{ fontWeight: 600 }}
              >
                {card.title}
              </Link>
              <Meta card={card} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Newsletter({ lang }: { lang: Language }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const email = String(new FormData(form).get("email") ?? "");
    setBusy(true);
    try {
      const result = await subscribe({ data: { email, lang } });
      setMessage(result.message);
      if (result.ok) form.reset();
    } catch {
      setMessage("Please enter a valid email address.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="gb-section gb-panel">
      <h2 className="gb-h2">Get new articles</h2>
      <form onSubmit={submit} style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <input
          className="gb-input"
          style={{ maxWidth: 340, background: "#fff" }}
          type="email"
          name="email"
          required
          maxLength={200}
          placeholder="you@example.com"
          aria-label="Email address"
        />
        <button className="gb-button gb-button-primary" disabled={busy}>
          {busy ? "Sending…" : "Subscribe"}
        </button>
      </form>
      <p role="status" className="gb-lead" style={{ fontSize: "0.9rem" }}>
        {message}
      </p>
    </section>
  );
}

export function HomeScreen({ home }: { home: Home }) {
  const { featured } = home;
  const categories = home.categories.filter((c) => c.count > 0);

  return (
    <BlogLayout lang="en">
      <h1 className="gb-h1">Ideas, guides and notes from GreyBox</h1>
      <p className="gb-lead">Practical writing on websites, software and technology.</p>

      {featured ? (
        <Link
          to={`/blog/${featured.language}/$slug`}
          params={{ slug: featured.slug }}
          className="gb-featured gb-section"
        >
          <Thumb card={featured} priority />
          <div>
            <span className="gb-badge">Featured</span>
            <h2 className="gb-h1" style={{ fontSize: "clamp(1.5rem, 3vw, 2.1rem)", marginTop: 12 }}>
              {featured.title}
            </h2>
            <p className="gb-lead">{featured.summary}</p>
            <div style={{ marginTop: 16 }}>
              <Meta card={featured} />
            </div>
          </div>
        </Link>
      ) : (
        <p className="gb-empty gb-section">No articles have been published yet.</p>
      )}

      {home.latest.length > 0 && (
        <section className="gb-section">
          <div className="gb-row">
            <h2 className="gb-h2">Latest articles</h2>
            <Link to="/blog/en" className="gb-link" style={{ marginBottom: 18 }}>
              View all
            </Link>
          </div>
          <CardGrid cards={home.latest} />
        </section>
      )}

      <div className="gb-columns">
        <Ranked title="Popular" cards={home.popular} />
        <Ranked title="Trending this week" cards={home.trending} />
      </div>

      <section className="gb-section" id="categories">
        <h2 className="gb-h2">Categories</h2>
        {categories.length ? (
          <div className="gb-chips">
            {categories.map((c) => (
              <Link key={c.slug} to="/blog/category/$slug" params={{ slug: c.slug }}>
                {c.name} <span aria-label={`${c.count} articles`}>({c.count})</span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="gb-empty">Categories appear here once articles are published.</p>
        )}
      </section>

      {home.author && (
        <section className="gb-section">
          <h2 className="gb-h2">About the author</h2>
          <AuthorBox author={home.author} />
        </section>
      )}

      <Newsletter lang="en" />
    </BlogLayout>
  );
}

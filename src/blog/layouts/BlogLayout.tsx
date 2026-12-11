import { Link, useNavigate } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";

import { LANGUAGES, LANGUAGE_NAMES, type Language } from "@/blog/types";

type Translation = { language: Language; slug: string };

export function BlogLayout({
  lang,
  children,
  translations,
  q = "",
}: {
  lang: Language;
  children: ReactNode;
  /** Set on article pages: the other published versions of this article. */
  translations?: Translation[];
  q?: string;
}) {
  const [open, setOpen] = useState(false);
  const [missing, setMissing] = useState<Language | null>(null);
  const navigate = useNavigate();

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    void navigate({ to: `/blog/${lang}`, search: value ? { q: value } : {} });
  };

  return (
    <div className="gb-root">
      <a href="#gb-content" className="gb-skip">
        Skip to content
      </a>
      <header className="gb-header">
        <div className="gb-wrap gb-bar">
          <Link to="/blog" className="gb-brand">
            <img src="/greybox-logo.png" alt="" width="34" height="34" />
            <span>
              GreyBox <span>Blog</span>
            </span>
          </Link>
          <button
            type="button"
            className="gb-menu"
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
          </button>
          <nav className="gb-nav" data-open={open} aria-label="Blog">
            <Link to={`/blog/${lang}`} onClick={() => setOpen(false)}>
              Articles
            </Link>
            <Link to="/blog" hash="categories" onClick={() => setOpen(false)}>
              Categories
            </Link>
            <Link to="/blog/about" onClick={() => setOpen(false)}>
              About
            </Link>
          </nav>
          <div className="gb-tools">
            <form role="search" className="gb-search" onSubmit={search}>
              <input
                key={q}
                className="gb-input"
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Search articles"
                aria-label="Search articles"
                maxLength={100}
              />
            </form>
            <div className="gb-langs" role="group" aria-label="Language">
              {LANGUAGES.map((code) => {
                const label = code.toUpperCase();
                if (code === lang) {
                  return (
                    <span key={code} aria-current="true" title={LANGUAGE_NAMES[code]}>
                      {label}
                    </span>
                  );
                }
                const target = translations?.find((t) => t.language === code);
                if (translations && !target) {
                  return (
                    <button key={code} type="button" onClick={() => setMissing(code)}>
                      {label}
                    </button>
                  );
                }
                return target ? (
                  <Link
                    key={code}
                    to={`/blog/${code}/$slug`}
                    params={{ slug: target.slug }}
                    title={LANGUAGE_NAMES[code]}
                  >
                    {label}
                  </Link>
                ) : (
                  <Link key={code} to={`/blog/${code}`} title={LANGUAGE_NAMES[code]}>
                    {label}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      <main id="gb-content" className="gb-main gb-wrap">
        {missing && (
          <p className="gb-notice" role="status">
            This article is not available in {LANGUAGE_NAMES[missing]} yet. You are reading the{" "}
            {LANGUAGE_NAMES[lang]} version.{" "}
            <Link to={`/blog/${missing}`}>Browse {LANGUAGE_NAMES[missing]} articles</Link>
          </p>
        )}
        {children}
      </main>

      <footer className="gb-footer">
        <div className="gb-wrap">
          <p>© GreyBox. Writing on web, software and technology.</p>
          <nav aria-label="Blog footer">
            <Link to="/blog/en">English</Link>
            <Link to="/blog/tl">Tanglish</Link>
            <Link to="/blog/about">About</Link>
            <a href="/blog/rss.xml">RSS</a>
            <a href="/">greybox.company</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}

import { Link, useMatch, useRouterState } from "@tanstack/react-router";
import { ArrowUp, House, Menu, X } from "lucide-react";
import { useState, type ReactNode } from "react";

import { CategoryMenu } from "@/blog/components/CategoryMenu";
import { HeaderSearch } from "@/blog/components/HeaderSearch";
import { NavigationLoading } from "@/blog/components/NavigationLoading";
import { BrandLogo, FOOTER, SocialLinks, TopBar } from "@/blog/components/TopBar";
import { LANGUAGES, LANGUAGE_NAMES, type Language, type Site } from "@/blog/types";

type Translation = { language: Language; slug: string };

const EMPTY: Site = {
  brand: {},
  about: null,
  author: null,
  articleCount: 0,
  topCategories: [],
  categories: [],
};

export function useSite(): Site {
  const match = useMatch({ from: "/blog", shouldThrow: false });
  return match?.loaderData?.site ?? EMPTY;
}

export const langSearch = (lang: Language) => (lang === "tl" ? { lang: "tl" as const } : {});

/** For links to /blog itself, which opens in Tanglish unless English is asked for. */
export const homeSearch = (lang: Language) => (lang === "en" ? { lang: "en" as const } : {});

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
  const home = useRouterState({ select: (s) => s.location.pathname === "/blog" });
  const site = useSite();
  const company = site.brand.companyName || "GreyBox Technologies";
  const withArticles = site.categories.filter((c) => c.count > 0);
  // The admin's choice, or else the categories with the most articles.
  const footerCategories = site.topCategories.length
    ? site.topCategories
    : [...withArticles].sort((a, b) => b.count - a.count).slice(0, 5);

  const close = () => setOpen(false);

  return (
    <div className="gb-root">
      <a href="#gb-content" className="gb-skip">
        Skip to content
      </a>
      <TopBar brand={site.brand} />
      <header className="gb-header">
        <div className="gb-wrap gb-bar">
          <Link to="/blog" search={homeSearch(lang)} className="gb-brand" onClick={close}>
            <BrandLogo brand={site.brand} size={36} decorative />
            <span className="gb-brand-text">
              <strong>
                GreyBox <span>Blog</span>
              </strong>
              <small>Tech • AI • Development • Insights</small>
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
            <Link to="/blog" search={homeSearch(lang)} data-on={home || undefined} onClick={close}>
              <House size={16} aria-hidden /> Home
            </Link>
            <CategoryMenu lang={lang} categories={site.categories} onSelect={close} />
            <Link to="/blog/about" search={langSearch(lang)} onClick={close}>
              About
            </Link>
          </nav>
          <div className="gb-tools">
            <HeaderSearch lang={lang} q={q} categories={site.categories} />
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
                  <Link
                    key={code}
                    to="/blog"
                    search={homeSearch(code)}
                    title={LANGUAGE_NAMES[code]}
                  >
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
        <NavigationLoading>{children}</NavigationLoading>
      </main>

      <footer className="gb-footer">
        <div className="gb-wrap gb-foot">
          <div>
            <Link to="/blog" search={homeSearch(lang)} className="gb-foot-brand">
              <BrandLogo brand={site.brand} size={38} decorative />
              <strong>
                GreyBox <span>Blog</span>
              </strong>
            </Link>
            <p>A {company} initiative. Writing on web, software and technology.</p>
            <p className="gb-follow">Follow us</p>
            <SocialLinks brand={site.brand} items={FOOTER} />
          </div>
          <nav aria-label="Explore">
            <h2>Explore</h2>
            <Link to={`/blog/${lang}`}>All Articles</Link>
            <Link to="/blog" search={homeSearch(lang)} hash="articles">
              Latest
            </Link>
            <Link to="/blog" search={{ ...homeSearch(lang), tab: "popular" }} hash="articles">
              Popular
            </Link>
            <Link to="/blog" search={{ ...homeSearch(lang), tab: "trending" }} hash="articles">
              Trending
            </Link>
            <Link to="/blog/categories" search={langSearch(lang)}>
              Categories
            </Link>
          </nav>
          {footerCategories.length > 0 && (
            <nav aria-label="Categories">
              <h2>Categories</h2>
              {footerCategories.map((c) => (
                <Link
                  key={c.slug}
                  to="/blog/category/$slug"
                  params={{ slug: c.slug }}
                  search={langSearch(lang)}
                >
                  {c.name}
                </Link>
              ))}
            </nav>
          )}
          <nav aria-label="Company">
            <h2>Company</h2>
            <a href={site.brand.websiteUrl || "/"}>{company}</a>
            <Link to="/blog/about" search={langSearch(lang)}>
              About GreyBox
            </Link>
            <a href="/services">Our Services</a>
            <a href="/contact">Contact</a>
            <a href="/privacy-policy">Privacy Policy</a>
            <a href="/terms-and-conditions">Terms</a>
          </nav>
        </div>
        <div className="gb-wrap">
          {/* Thirukkural 619, exactly as supplied: do not edit the Tamil text. */}
          <figure className="gb-kural" lang="ta">
            <blockquote>
              <p>
                <span>தெய்வத்தான் ஆகா தெனினும் முயற்சிதன்</span>
                <span>மெய்வருத்தக் கூலி தரும்.</span>
              </p>
            </blockquote>
          </figure>
          <div className="gb-foot-end">
            <p>
              © {new Date().getFullYear()} {company}. All rights reserved.
            </p>
            <button type="button" onClick={() => window.scrollTo({ top: 0 })}>
              Back to top <ArrowUp size={14} aria-hidden />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

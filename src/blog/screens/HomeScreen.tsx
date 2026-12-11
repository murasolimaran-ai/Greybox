import { Link } from "@tanstack/react-router";
import { ArrowRight, Flame, Pause, Play, Star, TrendingUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { AboutCard } from "@/blog/components/AboutCard";
import { Avatar, CardGrid, Meta, Thumb } from "@/blog/components/ArticleCard";
import { CategoryIcon } from "@/blog/components/icons";
import { SubscribeForm } from "@/blog/components/SubscribeForm";
import { BlogLayout, homeSearch, langSearch, useSite } from "@/blog/layouts/BlogLayout";
import type { ArticleList, Card, Home, Language } from "@/blog/types";
import { latestSix } from "@/blog/utils/home";

export type HomeTab = "latest" | "popular" | "trending";

function TopCategories({ lang }: { lang: Language }) {
  const { topCategories } = useSite();
  if (!topCategories.length) return null;
  return (
    <section className="gb-top" aria-labelledby="top-categories">
      <h2 id="top-categories">Top Categories</h2>
      <div className="gb-pills">
        {topCategories.map((c) => (
          <Link
            key={c.slug}
            to="/blog/category/$slug"
            params={{ slug: c.slug }}
            search={langSearch(lang)}
          >
            <CategoryIcon name={c.icon} />
            {c.name}
            <span aria-label={`${c.count} articles`}>{c.count}</span>
          </Link>
        ))}
        <Link to="/blog/categories" search={langSearch(lang)} className="gb-all">
          View All Categories <ArrowRight size={15} aria-hidden />
        </Link>
      </div>
    </section>
  );
}

const SLIDE_MS = 6000;
const PAGE_SIZE = 9;

/**
 * The large card moves through the featured and supporting articles by itself. It
 * waits while the mouse or keyboard is on it, and never moves for readers who
 * asked their device for less motion.
 */
function Featured({ featured, supporting }: { featured: Card; supporting: Card[] }) {
  const [index, setIndex] = useState(0);
  const { author } = useSite();
  const slides = [featured, ...supporting];
  const card = slides[index] ?? featured;
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [still, setStill] = useState(true);
  const touch = useRef<number | null>(null);
  const count = slides.length;
  const move = (step: number) => setIndex((i) => (i + step + count) % count);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setStill(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (paused || held || still || count < 2) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [index, paused, held, still, count]);

  return (
    <div className="gb-spot">
      <article
        className="gb-feature"
        onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setHeld(false)}
        onFocus={(e) => e.target.matches(":focus-visible") && setHeld(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}
        onTouchStart={(e) => (touch.current = e.touches[0]?.clientX ?? null)}
        onTouchEnd={(e) => {
          const end = e.changedTouches[0]?.clientX;
          if (touch.current === null || end === undefined || count < 2) return;
          if (Math.abs(end - touch.current) > 50) move(end < touch.current ? 1 : -1);
          touch.current = null;
        }}
      >
        <Thumb key={card.id} card={card} priority sizes="(min-width: 920px) 760px, 100vw" />
        <div className="gb-feature-text">
          <p>
            {index === 0 && (
              <span className="gb-star">
                <Star size={12} aria-hidden fill="currentColor" /> Featured
              </span>
            )}
            {card.category && <span className="gb-badge">{card.category.name}</span>}
          </p>
          <h2>{card.title}</h2>
          <p className="gb-feature-summary">{card.summary}</p>
          <div className="gb-feature-foot">
            <span className="gb-byline">
              <Avatar author={author} size={34} />
              {card.author}
            </span>
            <Meta card={card} likes={false} />
            <Link
              to={`/blog/${card.language}/$slug`}
              params={{ slug: card.slug }}
              className="gb-button gb-button-primary"
            >
              Read Article <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
          {slides.length > 1 && (
            <div className="gb-dots" role="group" aria-label="Featured articles">
              {slides.map((slide, i) => (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Show ${slide.title}`}
                  aria-pressed={i === index}
                  onClick={() => setIndex(i)}
                />
              ))}
              {!still && (
                <button
                  type="button"
                  className="gb-pause"
                  aria-label={paused ? "Play slides" : "Pause slides"}
                  onClick={() => setPaused(!paused)}
                >
                  {paused ? <Play size={12} aria-hidden /> : <Pause size={12} aria-hidden />}
                </button>
              )}
            </div>
          )}
        </div>
      </article>
      {supporting.length > 0 && (
        <div className="gb-side">
          {supporting.map((s) => (
            <Link
              key={s.id}
              to={`/blog/${s.language}/$slug`}
              params={{ slug: s.slug }}
              className="gb-item"
            >
              <Thumb card={s} sizes="140px" />
              <span>
                {s.category && <span className="gb-small">{s.category.name}</span>}
                <h3>{s.title}</h3>
                <Meta card={s} likes={false} />
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

const TABS = [
  ["latest", "Latest Articles", null],
  ["popular", "Popular", TrendingUp],
  ["trending", "Trending", Flame],
] as const;

const EMPTY_TAB = {
  latest: "No articles have been published yet.",
  popular: "Popular articles appear here once readers have visited or liked them.",
  trending: "Nothing is trending yet. This fills up from recent reading activity.",
};

export function HomeScreen({
  home,
  all,
  page,
  lang,
  tab,
}: {
  home: Home;
  all: ArticleList | null;
  page: number;
  lang: Language;
  tab: HomeTab;
}) {
  const cards =
    tab === "latest" ? latestSix(home.newest, home.pinned) : (home[tab] satisfies Card[]);
  const pages = Math.max(1, Math.ceil((all?.total ?? 0) / PAGE_SIZE));
  const search = (nextTab: HomeTab, nextPage: number) => ({
    ...homeSearch(lang),
    ...(nextTab === "latest" ? {} : { tab: nextTab }),
    ...(nextPage > 1 ? { page: nextPage } : {}),
  });

  return (
    <BlogLayout lang={lang}>
      <h1 className="gb-hidden">GreyBox Blog</h1>
      <TopCategories lang={lang} />
      {home.featured && (
        <Featured
          key={home.featured.id}
          featured={home.featured}
          supporting={home.supporting.slice(0, 3)}
        />
      )}

      <section className="gb-section" id="articles">
        <div className="gb-tabs">
          <nav aria-label="Article ranking">
            {TABS.map(([key, label, Icon]) => (
              <Link
                key={key}
                to="/blog"
                search={search(key, page)}
                resetScroll={false}
                replace
                data-on={tab === key || undefined}
              >
                {Icon && <Icon size={17} aria-hidden />}
                {label}
              </Link>
            ))}
          </nav>
          <Link to={`/blog/${lang}`} className="gb-link">
            View All <ArrowRight size={15} aria-hidden />
          </Link>
        </div>
        {cards.length ? <CardGrid cards={cards} /> : <p className="gb-empty">{EMPTY_TAB[tab]}</p>}
      </section>

      {all && all.total > 0 && (
        <section className="gb-section" id="all-articles" aria-labelledby="all-articles-title">
          <h2 className="gb-h2" id="all-articles-title">
            All Articles
          </h2>
          {all.items.length ? (
            <CardGrid cards={all.items} />
          ) : (
            <p className="gb-empty">There are no articles on this page.</p>
          )}
          {pages > 1 && (
            <nav className="gb-pager" aria-label="All articles pages">
              {page > 1 && (
                <Link
                  to="/blog"
                  search={search(tab, page - 1)}
                  hash="all-articles"
                  className="gb-button"
                >
                  Newer
                </Link>
              )}
              <span className="gb-small">
                Page {page} of {pages}
              </span>
              {page < pages && (
                <Link
                  to="/blog"
                  search={search(tab, page + 1)}
                  hash="all-articles"
                  className="gb-button"
                >
                  Older
                </Link>
              )}
            </nav>
          )}
        </section>
      )}

      <AboutCard />
      <SubscribeForm key={lang} lang={lang} source={{ type: "home" }} />
    </BlogLayout>
  );
}

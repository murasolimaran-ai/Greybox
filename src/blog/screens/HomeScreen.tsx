import { Link } from "@tanstack/react-router";
import { ArrowRight, Flame, Star, TrendingUp } from "lucide-react";
import { useState } from "react";

import { AboutCard } from "@/blog/components/AboutCard";
import { Avatar, CardGrid, Meta, Thumb } from "@/blog/components/ArticleCard";
import { CategoryIcon } from "@/blog/components/icons";
import { SubscribeForm } from "@/blog/components/SubscribeForm";
import { BlogLayout, langSearch, useSite } from "@/blog/layouts/BlogLayout";
import type { Card, Home, Language } from "@/blog/types";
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

/** The large card. The dots move between the featured and supporting articles. */
function Featured({ featured, supporting }: { featured: Card; supporting: Card[] }) {
  const [index, setIndex] = useState(0);
  const { author } = useSite();
  const slides = [featured, ...supporting];
  const card = slides[index] ?? featured;

  return (
    <div className="gb-spot">
      <article className="gb-feature">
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

export function HomeScreen({ home, lang, tab }: { home: Home; lang: Language; tab: HomeTab }) {
  const cards =
    tab === "latest" ? latestSix(home.newest, home.pinned) : (home[tab] satisfies Card[]);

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
                search={{ ...langSearch(lang), ...(key === "latest" ? {} : { tab: key }) }}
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

      <AboutCard />
      <SubscribeForm key={lang} lang={lang} source={{ type: "home" }} />
    </BlogLayout>
  );
}

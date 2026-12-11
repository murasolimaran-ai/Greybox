import { Link, useCanGoBack, useRouter } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Bookmark, Heart, Share2 } from "lucide-react";
import { useEffect, useState } from "react";

import { Avatar, AuthorBox, Thumb } from "@/blog/components/ArticleCard";
import { ShareDialog } from "@/blog/components/ShareDialog";
import { SubscribeForm } from "@/blog/components/SubscribeForm";
import { BlogLayout, homeSearch, langSearch } from "@/blog/layouts/BlogLayout";
import { openArticle, setLike, type LikeState } from "@/blog/server/public.functions";
import { ARTICLE_CSS } from "@/blog/styles/article-css";
import type { Article, TocItem } from "@/blog/types";
import { formatDate } from "@/blog/utils/date";
import { imageProps } from "@/blog/utils/media";

function ReadingProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return <div className="gb-progress" style={{ transform: `scaleX(${progress})` }} aria-hidden />;
}

/** Contents list; the section being read is marked. */
function Toc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState("");
  useEffect(() => {
    const update = () => {
      let current = items[0]?.id ?? "";
      for (const item of items) {
        const heading = document.getElementById(item.id);
        if (heading && heading.getBoundingClientRect().top <= 130) current = item.id;
      }
      setActive(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [items]);

  // Headings the author numbered ("1. Setup") get no second number from the list.
  const numbered = items.some((i) => i.level === 2 && /^\d{1,2}\s*[.):]\s/.test(i.text));

  return (
    <details className="gb-toc">
      <summary>Table of Contents</summary>
      <ol data-numbered={numbered || undefined}>
        {items.map((item) => (
          <li key={item.id} data-level={item.level}>
            <a href={`#${item.id}`} aria-current={active === item.id ? "location" : undefined}>
              {item.text}
            </a>
          </li>
        ))}
      </ol>
    </details>
  );
}

/** One like state shared by the buttons above and below the article. */
function useLikes(article: Article) {
  const [state, setState] = useState<LikeState>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let current = true;
    setState(null);
    openArticle({ data: { id: article.id } })
      .then((result) => current && setState(result))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [article.id]);

  const toggle = async () => {
    if (!state) return;
    setBusy(true);
    try {
      const result = await setLike({ data: { id: article.id, liked: !state.liked } });
      if (result) setState(result);
    } finally {
      setBusy(false);
    }
  };

  return {
    count: state?.count ?? article.likes,
    liked: state?.liked ?? false,
    disabled: !state || busy,
    toggle,
  };
}

function Actions({ likes, onShare }: { likes: ReturnType<typeof useLikes>; onShare: () => void }) {
  return (
    <div className="gb-actions">
      <button
        type="button"
        className="gb-button gb-pill"
        aria-pressed={likes.liked}
        aria-label={`${likes.liked ? "Unlike" : "Like"}, ${likes.count} likes`}
        disabled={likes.disabled}
        onClick={likes.toggle}
      >
        <Heart size={17} aria-hidden fill={likes.liked ? "currentColor" : "none"} />
        {likes.count}
      </button>
      <button type="button" className="gb-button gb-pill" onClick={onShare}>
        <Share2 size={16} aria-hidden /> Share
      </button>
    </div>
  );
}

export function ArticleScreen({ article, url }: { article: Article; url: string }) {
  const likes = useLikes(article);
  const [sharing, setSharing] = useState(false);
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const lang = article.language;
  const share = () => setSharing(true);

  return (
    <BlogLayout lang={lang} translations={article.translations}>
      <ReadingProgress />
      <style dangerouslySetInnerHTML={{ __html: ARTICLE_CSS + article.css }} />
      <article className="gb-reading" lang={lang === "tl" ? "ta-Latn" : "en"}>
        <button
          type="button"
          className="gb-back"
          onClick={() =>
            canGoBack ? router.history.back() : void router.navigate({ to: `/blog/${lang}` })
          }
        >
          <ArrowLeft size={16} aria-hidden /> Back to Articles
        </button>

        <nav className="gb-crumbs" aria-label="Breadcrumb">
          <Link to="/blog" search={homeSearch(lang)}>
            Home
          </Link>
          <span aria-hidden>›</span>
          {article.category && (
            <>
              <Link
                to="/blog/category/$slug"
                params={{ slug: article.category.slug }}
                search={langSearch(lang)}
              >
                {article.category.name}
              </Link>
              <span aria-hidden>›</span>
            </>
          )}
          <span aria-current="page">{article.title}</span>
        </nav>

        {article.category && <span className="gb-solid">{article.category.name}</span>}
        <h1 className="gb-h1">{article.title}</h1>
        {article.summary && <p className="gb-lead">{article.summary}</p>}

        <div className="gb-row gb-byrow">
          <div className="gb-byline">
            <Avatar author={article.authorProfile} />
            <div>
              <strong>{article.author ?? "GreyBox"}</strong>
              <span className="gb-small">
                Published:{" "}
                <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>
                {" · "}Updated:{" "}
                <time dateTime={article.updatedAt}>{formatDate(article.updatedAt)}</time>
                {" · "}
                {article.readingMinutes} min read
              </span>
            </div>
          </div>
          <Actions likes={likes} onShare={share} />
        </div>

        {article.featured && (
          <figure className="gb-hero">
            <img
              width={1600}
              height={900}
              {...imageProps(article.featured, "(min-width: 840px) 800px, 100vw")}
              fetchPriority="high"
            />
            {(article.featured.caption || article.featured.credit) && (
              <figcaption>
                {article.featured.caption}
                {article.featured.credit && ` · ${article.featured.credit}`}
              </figcaption>
            )}
          </figure>
        )}

        {article.toc.length > 1 && <Toc key={article.id} items={article.toc} />}

        {/* Sanitised on the server when the article was saved. */}
        <div
          className="gb-article"
          style={{ marginTop: 28 }}
          dangerouslySetInnerHTML={{ __html: article.html }}
        />

        {article.tags.length > 0 && (
          <div className="gb-tags" aria-label="Tags">
            {article.tags.map((tag) => (
              <span key={tag.slug} className="gb-badge">
                #{tag.name}
              </span>
            ))}
          </div>
        )}

        <div className="gb-row gb-section">
          <Actions likes={likes} onShare={share} />
        </div>

        {article.authorProfile && (
          <section className="gb-panel gb-section">
            <AuthorBox author={article.authorProfile} />
          </section>
        )}

        <nav className="gb-prevnext gb-section" aria-label="Previous and next article">
          {article.previous ? (
            <Link to={`/blog/${lang}/$slug`} params={{ slug: article.previous.slug }}>
              <span className="gb-small">← Previous</span>
              {article.previous.title}
            </Link>
          ) : (
            <span />
          )}
          {article.next && (
            <Link to={`/blog/${lang}/$slug`} params={{ slug: article.next.slug }}>
              <span className="gb-small">Next →</span>
              {article.next.title}
            </Link>
          )}
        </nav>
      </article>

      {article.related.length > 0 && (
        <section className="gb-related gb-reading gb-section">
          <div className="gb-row">
            <h2>
              <Bookmark size={19} aria-hidden /> You Might Also Like
            </h2>
            <Link to={`/blog/${lang}`} className="gb-link">
              View All <ArrowRight size={15} aria-hidden />
            </Link>
          </div>
          <div>
            {article.related.map((card) => (
              <Link
                key={card.id}
                to={`/blog/${card.language}/$slug`}
                params={{ slug: card.slug }}
                className="gb-card"
              >
                <Thumb card={card} sizes="260px" />
                <span className="gb-card-body">
                  <h3>{card.title}</h3>
                  <span className="gb-small">
                    {card.category && <b>{card.category.name}</b>} · {card.readingMinutes} min
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="gb-reading">
        {/* Keyed so a message from one article does not carry to the next. */}
        <SubscribeForm
          key={article.id}
          lang={lang}
          source={{ type: "article", translationId: article.id }}
        />
      </div>

      {sharing && <ShareDialog title={article.title} url={url} onClose={() => setSharing(false)} />}
    </BlogLayout>
  );
}

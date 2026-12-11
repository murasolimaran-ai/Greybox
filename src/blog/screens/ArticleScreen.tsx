import { Link, useCanGoBack, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Heart, Link2, Share2 } from "lucide-react";
import { useEffect, useState } from "react";

import { AuthorBox, CardGrid } from "@/blog/components/ArticleCard";
import { SubscribeForm } from "@/blog/components/SubscribeForm";
import { BlogLayout } from "@/blog/layouts/BlogLayout";
import { openArticle, setLike, type LikeState } from "@/blog/server/public.functions";
import { ARTICLE_CSS } from "@/blog/styles/article-css";
import type { Article } from "@/blog/types";
import { formatDate } from "@/blog/utils/date";
import { imageProps, mediaUrl } from "@/blog/utils/media";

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

function LikeButton({ likes }: { likes: ReturnType<typeof useLikes> }) {
  return (
    <button
      type="button"
      className="gb-button"
      aria-pressed={likes.liked}
      disabled={likes.disabled}
      onClick={likes.toggle}
    >
      <Heart size={17} aria-hidden fill={likes.liked ? "#635BDB" : "none"} color="#635BDB" />
      {likes.liked ? "Liked" : "Like"} · {likes.count}
    </button>
  );
}

function ShareButtons({ title, url }: { title: string; url: string }) {
  const [copied, setCopied] = useState(false);
  const text = encodeURIComponent(title);
  const link = encodeURIComponent(url);
  return (
    <div className="gb-chips" aria-label="Share this article">
      <button
        type="button"
        className="gb-button"
        onClick={async () => {
          if (navigator.share) {
            await navigator.share({ title, url }).catch(() => {});
          } else {
            await navigator.clipboard.writeText(url);
            setCopied(true);
          }
        }}
      >
        <Share2 size={16} aria-hidden /> Share
      </button>
      <button
        type="button"
        className="gb-button"
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
        }}
      >
        <Link2 size={16} aria-hidden /> {copied ? "Copied" : "Copy link"}
      </button>
      {[
        ["WhatsApp", `https://wa.me/?text=${text}%20${link}`],
        ["X", `https://x.com/intent/post?text=${text}&url=${link}`],
        ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${link}`],
      ].map(([name, href]) => (
        <a key={name} href={href} target="_blank" rel="noopener noreferrer" className="gb-button">
          {name}
        </a>
      ))}
    </div>
  );
}

export function ArticleScreen({ article, url }: { article: Article; url: string }) {
  const likes = useLikes(article);
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const lang = article.language;

  return (
    <BlogLayout lang={lang} translations={article.translations}>
      <ReadingProgress />
      <style dangerouslySetInnerHTML={{ __html: ARTICLE_CSS + article.css }} />
      <article className="gb-reading" lang={lang === "tl" ? "ta-Latn" : "en"}>
        <button
          type="button"
          className="gb-button"
          onClick={() =>
            canGoBack ? router.history.back() : void router.navigate({ to: `/blog/${lang}` })
          }
        >
          <ArrowLeft size={16} aria-hidden /> Back to Articles
        </button>

        <nav className="gb-crumbs" aria-label="Breadcrumb">
          <Link to="/blog">Blog</Link>
          <span aria-hidden>/</span>
          {article.category && (
            <>
              <Link to="/blog/category/$slug" params={{ slug: article.category.slug }}>
                {article.category.name}
              </Link>
              <span aria-hidden>/</span>
            </>
          )}
          <span aria-current="page">{article.title}</span>
        </nav>

        {article.category && <span className="gb-badge">{article.category.name}</span>}
        <h1 className="gb-h1" style={{ marginTop: 12 }}>
          {article.title}
        </h1>
        {article.summary && <p className="gb-lead">{article.summary}</p>}

        <div className="gb-row" style={{ marginTop: 20 }}>
          <div className="gb-author" style={{ alignItems: "center" }}>
            {article.authorProfile?.photoPath && (
              <img
                className="gb-avatar"
                src={mediaUrl(article.authorProfile.photoPath)}
                alt=""
                width="56"
                height="56"
              />
            )}
            <div className="gb-meta">
              <strong style={{ color: "#171B2D" }}>{article.author ?? "GreyBox"}</strong>
              <span>
                Published{" "}
                <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>
              </span>
              <span>
                Updated <time dateTime={article.updatedAt}>{formatDate(article.updatedAt)}</time>
              </span>
              <span>{article.readingMinutes} min read</span>
            </div>
          </div>
          <LikeButton likes={likes} />
        </div>

        {article.featured && (
          <figure className="gb-hero">
            <img
              {...imageProps(article.featured, "(min-width: 800px) 760px, 100vw")}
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

        {article.toc.length > 1 && (
          <details className="gb-toc" open>
            <summary>In this article</summary>
            <ol>
              {article.toc.map((item) => (
                <li key={item.id} data-level={item.level}>
                  <a href={`#${item.id}`}>{item.text}</a>
                </li>
              ))}
            </ol>
          </details>
        )}

        {/* Sanitised on the server when the article was saved. */}
        <div
          className="gb-article"
          style={{ marginTop: 28 }}
          dangerouslySetInnerHTML={{ __html: article.html }}
        />

        {article.tags.length > 0 && (
          <div className="gb-chips" style={{ marginTop: 32 }} aria-label="Tags">
            {article.tags.map((tag) => (
              <span key={tag.slug} className="gb-badge">
                #{tag.name}
              </span>
            ))}
          </div>
        )}

        <div className="gb-row gb-section">
          <LikeButton likes={likes} />
          <ShareButtons title={article.title} url={url} />
        </div>

        {article.authorProfile && (
          <section className="gb-panel gb-section">
            <AuthorBox author={article.authorProfile} />
          </section>
        )}

        {/* Keyed so a message from one article does not carry to the next. */}
        <SubscribeForm
          key={article.id}
          lang={lang}
          source={{ type: "article", translationId: article.id }}
        />

        <nav className="gb-row gb-section" aria-label="Previous and next article">
          {article.previous ? (
            <Link
              to={`/blog/${lang}/$slug`}
              params={{ slug: article.previous.slug }}
              className="gb-button"
              style={{ paddingBlock: 10 }}
            >
              ← {article.previous.title}
            </Link>
          ) : (
            <span />
          )}
          {article.next && (
            <Link
              to={`/blog/${lang}/$slug`}
              params={{ slug: article.next.slug }}
              className="gb-button"
              style={{ paddingBlock: 10 }}
            >
              {article.next.title} →
            </Link>
          )}
        </nav>
      </article>

      {article.related.length > 0 && (
        <section className="gb-section">
          <h2 className="gb-h2">Related articles</h2>
          <CardGrid cards={article.related} />
        </section>
      )}
    </BlogLayout>
  );
}

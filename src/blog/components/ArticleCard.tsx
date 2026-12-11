import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";

import { LANGUAGE_NAMES, type Author, type Card } from "@/blog/types";
import { formatDate } from "@/blog/utils/date";
import { imageProps, mediaUrl } from "@/blog/utils/media";

export function Thumb({ card, priority = false }: { card: Card; priority?: boolean }) {
  return (
    <div className="gb-thumb">
      {card.image ? (
        <img
          {...imageProps(card.image, priority ? "(min-width: 920px) 600px, 100vw" : "380px")}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
        />
      ) : (
        <span aria-hidden>{card.title.slice(0, 1)}</span>
      )}
    </div>
  );
}

export function Meta({ card }: { card: Card }) {
  return (
    <div className="gb-meta">
      {card.author && <span>{card.author}</span>}
      <time dateTime={card.publishedAt}>{formatDate(card.publishedAt)}</time>
      <span>{card.readingMinutes} min read</span>
      <span title={LANGUAGE_NAMES[card.language]}>{card.language.toUpperCase()}</span>
      {card.likes > 0 && (
        <span aria-label={`${card.likes} likes`}>
          <Heart size={13} aria-hidden style={{ display: "inline", verticalAlign: "-2px" }} />{" "}
          {card.likes}
        </span>
      )}
    </div>
  );
}

export function ArticleCard({ card }: { card: Card }) {
  return (
    <Link to={`/blog/${card.language}/$slug`} params={{ slug: card.slug }} className="gb-card">
      <Thumb card={card} />
      <div className="gb-card-body">
        {card.category && <span className="gb-badge">{card.category.name}</span>}
        <h3>{card.title}</h3>
        <p>{card.summary}</p>
        <Meta card={card} />
      </div>
    </Link>
  );
}

export function CardGrid({ cards }: { cards: Card[] }) {
  return (
    <div className="gb-grid">
      {cards.map((card) => (
        <ArticleCard key={card.id} card={card} />
      ))}
    </div>
  );
}

export function AuthorBox({ author }: { author: Author }) {
  return (
    <div className="gb-author">
      {author.photoPath ? (
        <img
          className="gb-avatar"
          src={mediaUrl(author.photoPath)}
          alt=""
          width="56"
          height="56"
          loading="lazy"
        />
      ) : (
        <span className="gb-avatar" aria-hidden>
          {author.name.slice(0, 1)}
        </span>
      )}
      <div>
        <p style={{ fontWeight: 700 }}>{author.name}</p>
        <p className="gb-lead" style={{ marginTop: 4, fontSize: "0.95rem" }}>
          {author.bio || "Writes for the GreyBox blog."}
        </p>
      </div>
    </div>
  );
}

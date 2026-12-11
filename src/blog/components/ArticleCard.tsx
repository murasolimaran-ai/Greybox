import { Link } from "@tanstack/react-router";
import { CalendarDays, Clock, Heart } from "lucide-react";

import type { Author, Card } from "@/blog/types";
import { formatDate } from "@/blog/utils/date";
import { imageProps, mediaUrl } from "@/blog/utils/media";

export function Thumb({
  card,
  priority = false,
  sizes = "(min-width: 920px) 370px, (min-width: 640px) 50vw, 100vw",
}: {
  card: Card;
  priority?: boolean;
  sizes?: string;
}) {
  return (
    <span className="gb-thumb">
      {card.image ? (
        <img
          width={1600}
          height={900}
          {...imageProps(card.image, sizes)}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
        />
      ) : (
        <span aria-hidden>{card.title.slice(0, 1)}</span>
      )}
    </span>
  );
}

export function Meta({ card, likes = true }: { card: Card; likes?: boolean }) {
  return (
    <span className="gb-meta">
      <span>
        <CalendarDays size={13} aria-hidden />
        <time dateTime={card.publishedAt}>{formatDate(card.publishedAt)}</time>
      </span>
      <span>
        <Clock size={13} aria-hidden /> {card.readingMinutes} min read
      </span>
      {likes && (
        <span className="gb-likes" aria-label={`${card.likes} likes`}>
          <Heart size={14} aria-hidden /> {card.likes}
        </span>
      )}
    </span>
  );
}

const link = (card: Card) => ({
  to: `/blog/${card.language}/$slug` as const,
  params: { slug: card.slug },
});

export function ArticleCard({ card }: { card: Card }) {
  return (
    <Link {...link(card)} className="gb-card">
      <span className="gb-card-image">
        <Thumb card={card} />
        {card.category && <span className="gb-over">{card.category.name}</span>}
      </span>
      <span className="gb-card-body">
        <h3>{card.title}</h3>
        <p>{card.summary}</p>
        <Meta card={card} />
      </span>
    </Link>
  );
}

/** Small thumbnail beside the title. */
export function ArticleRow({ card }: { card: Card }) {
  return (
    <Link {...link(card)} className="gb-item">
      <Thumb card={card} sizes="140px" />
      <span>
        <h3>{card.title}</h3>
        <Meta card={card} />
      </span>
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

export function Avatar({ author, size = 44 }: { author: Author | null; size?: number }) {
  const style = { width: size, height: size };
  return author?.photoPath ? (
    <img
      className="gb-avatar"
      src={mediaUrl(author.photoPath)}
      alt=""
      width={size}
      height={size}
      style={style}
      loading="lazy"
    />
  ) : (
    <span className="gb-avatar" style={style} aria-hidden>
      {(author?.name ?? "G").slice(0, 1)}
    </span>
  );
}

export function AuthorBox({ author }: { author: Author }) {
  return (
    <div className="gb-author">
      <Avatar author={author} size={56} />
      <div>
        <p style={{ fontWeight: 700 }}>{author.name}</p>
        {author.title && <p className="gb-small">{author.title}</p>}
        <p className="gb-lead" style={{ marginTop: 4, fontSize: "0.95rem" }}>
          {author.bio || "Writes for the GreyBox blog."}
        </p>
      </div>
    </div>
  );
}

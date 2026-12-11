import { Link, useNavigate } from "@tanstack/react-router";
import { Hash, Search } from "lucide-react";
import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react";

import { Thumb } from "@/blog/components/ArticleCard";
import { CategoryIcon } from "@/blog/components/icons";
import { InlineLoader } from "@/blog/components/Loader";
import { getSuggestions, type Suggestions } from "@/blog/server/public.functions";
import type { Category, Language } from "@/blog/types";

/** Marks the typed letters inside a name or title. */
function Marked({ text, q }: { text: string; q: string }) {
  const at = text.toLowerCase().indexOf(q.toLowerCase());
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + q.length)}</mark>
      {text.slice(at + q.length)}
    </>
  );
}

const optionId = (index: number) => `gb-option-${index}`;

export function HeaderSearch({
  lang,
  q,
  categories,
}: {
  lang: Language;
  q: string;
  categories: Category[];
}) {
  const [value, setValue] = useState(q);
  const [open, setOpen] = useState(false);
  const [found, setFound] = useState<(Suggestions & { q: string }) | null>(null);
  const [active, setActive] = useState(-1);
  const navigate = useNavigate();
  const text = value.trim();
  const show = open && text.length >= 2;

  useEffect(() => setValue(q), [q]);
  useEffect(() => {
    setActive(-1);
    if (!show) return;
    let current = true;
    const timer = setTimeout(() => {
      getSuggestions({ data: { lang, q: text } })
        .catch(() => ({ tags: [], articles: [] }))
        .then((result) => current && setFound({ ...result, q: text }));
    }, 200);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [text, show, lang]);

  // The list scrolls, so keep the option chosen with the arrow keys in view.
  useEffect(() => {
    if (active >= 0)
      document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const loading = show && found?.q !== text;
  const results = !loading && found ? found : { tags: [], articles: [] };
  const lower = text.toLowerCase();
  const topics = show ? categories.filter((c) => c.name.toLowerCase().includes(lower)) : [];
  const tags = results.tags.filter((tag) => !topics.some((c) => c.name === tag));
  const topicCount = topics.length + tags.length;
  const count = topicCount + results.articles.length + 1;

  const close = () => setOpen(false);
  const option = (index: number) => ({
    id: optionId(index),
    role: "option",
    "aria-selected": index === active,
    tabIndex: -1,
    onClick: close,
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    close();
    void navigate({ to: `/blog/${lang}`, search: text ? { q: text } : {} });
  };

  const keys = (event: KeyboardEvent) => {
    if (event.key === "Escape") return close();
    if (!show) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i < 0 && step < 0 ? count - 1 : (i + step + count) % count));
    }
    if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      document.getElementById(optionId(active))?.click();
    }
  };

  return (
    <form
      role="search"
      className="gb-search"
      onSubmit={submit}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && close()}
      onKeyDown={keys}
    >
      <input
        type="search"
        role="combobox"
        aria-expanded={show}
        aria-controls="gb-suggest"
        aria-autocomplete="list"
        aria-activedescendant={show && active >= 0 ? optionId(active) : undefined}
        autoComplete="off"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Search articles, topics…"
        aria-label="Search articles"
        maxLength={100}
      />
      <button type="submit" aria-label="Search">
        <Search size={18} aria-hidden />
      </button>
      {show && (
        // Keeps the cursor in the box while a suggestion is clicked.
        <div className="gb-suggest" id="gb-suggest" onMouseDown={(e) => e.preventDefault()}>
          <div role="listbox" aria-label="Suggestions">
            {topicCount > 0 && <p aria-hidden>Topics</p>}
            {topics.map((c, i) => (
              <Link
                key={c.slug}
                to="/blog/category/$slug"
                params={{ slug: c.slug }}
                search={lang === "tl" ? { lang: "tl" } : {}}
                {...option(i)}
              >
                <CategoryIcon name={c.icon} size={16} />
                <span>
                  <Marked text={c.name} q={text} />
                </span>
              </Link>
            ))}
            {tags.map((tag, i) => (
              <Link
                key={tag}
                to={`/blog/${lang}`}
                search={{ q: tag }}
                {...option(topics.length + i)}
              >
                <Hash size={16} aria-hidden />
                <span>
                  <Marked text={tag} q={text} />
                </span>
              </Link>
            ))}
            {results.articles.length > 0 && <p aria-hidden>Articles</p>}
            {results.articles.map((card, i) => (
              <Link
                key={card.id}
                to={`/blog/${card.language}/$slug`}
                params={{ slug: card.slug }}
                {...option(topicCount + i)}
              >
                <Thumb card={card} sizes="64px" />
                <span>
                  <Marked text={card.title} q={text} />
                  {card.category && <small>{card.category.name}</small>}
                </span>
              </Link>
            ))}
            <Link to={`/blog/${lang}`} search={{ q: text }} {...option(count - 1)}>
              <Search size={16} aria-hidden />
              <span>Search for “{text}”</span>
            </Link>
          </div>
          {loading && <InlineLoader label="Searching" />}
          {!loading && count === 1 && (
            <p role="status">No matches. Press Enter to search all articles.</p>
          )}
        </div>
      )}
    </form>
  );
}

import { Link, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { getSuggestions } from "@/blog/server/public.functions";
import type { Language } from "@/blog/types";

export function HeaderSearch({ lang, q }: { lang: Language; q: string }) {
  const [value, setValue] = useState(q);
  const [open, setOpen] = useState(false);
  const [found, setFound] = useState<{ slug: string; title: string }[]>([]);
  const navigate = useNavigate();

  useEffect(() => setValue(q), [q]);
  useEffect(() => {
    const text = value.trim();
    setFound([]);
    if (!open || text.length < 2) return;
    let current = true;
    const timer = setTimeout(() => {
      getSuggestions({ data: { lang, q: text } })
        .then((items) => current && setFound(items))
        .catch(() => {});
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [value, open, lang]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setOpen(false);
    const text = value.trim();
    void navigate({ to: `/blog/${lang}`, search: text ? { q: text } : {} });
  };

  return (
    <form
      role="search"
      className="gb-search"
      onSubmit={submit}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <input
        type="search"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setOpen(true);
        }}
        placeholder="Search articles, topics…"
        aria-label="Search articles"
        maxLength={100}
      />
      <button type="submit" aria-label="Search">
        <Search size={18} aria-hidden />
      </button>
      {open && found.length > 0 && (
        <ul className="gb-suggest" aria-label="Suggestions">
          {found.map((item) => (
            <li key={item.slug}>
              <Link
                to={`/blog/${lang}/$slug`}
                params={{ slug: item.slug }}
                onClick={() => setOpen(false)}
              >
                {item.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}

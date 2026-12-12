import { useMemo, useState } from "react";

import { readContent } from "@/blog/utils/rules";
import { suggest } from "@/blog/utils/seo-suggest";

type Patch = {
  focusKeyword?: string;
  secondaryKeywords?: string;
  seoTitle?: string;
  metaDescription?: string;
  slug?: string;
};

type Current = {
  title: string;
  summary: string;
  sourceHtml: string;
  focusKeyword: string;
  secondaryKeywords: string;
  seoTitle: string;
  metaDescription: string;
  slug: string;
};

type Row = { key: string; label: string; now: string; next: string; patch: Patch };

/** Ideas worked out from the article text. Nothing changes until Accept is pressed. */
export function SeoSuggestions({
  form,
  onAccept,
  slugLocked,
}: {
  form: Current;
  onAccept: (patch: Patch) => void;
  slugLocked: boolean;
}) {
  const [rejected, setRejected] = useState<string[]>([]);
  const ideas = useMemo(() => {
    const text = readContent(form.sourceHtml, form.title).text;
    return suggest({ title: form.title, summary: form.summary, text });
  }, [form.sourceHtml, form.title, form.summary]);

  const secondary = ideas.secondaryKeywords.join(", ");
  const rows: Row[] = [
    {
      key: "focusKeyword",
      label: "Focus keyword",
      now: form.focusKeyword,
      next: ideas.focusKeyword,
      patch: { focusKeyword: ideas.focusKeyword },
    },
    {
      key: "secondaryKeywords",
      label: "Secondary keywords",
      now: form.secondaryKeywords,
      next: secondary,
      patch: { secondaryKeywords: secondary },
    },
    {
      key: "seoTitle",
      label: "SEO title",
      now: form.seoTitle,
      next: ideas.seoTitle,
      patch: { seoTitle: ideas.seoTitle },
    },
    {
      key: "metaDescription",
      label: "Meta description",
      now: form.metaDescription,
      next: ideas.metaDescription,
      patch: { metaDescription: ideas.metaDescription },
    },
    ...(slugLocked
      ? []
      : [
          {
            key: "slug",
            label: "Slug",
            now: form.slug,
            next: ideas.slug,
            patch: { slug: ideas.slug },
          },
        ]),
  ].filter(
    (r) => r.next && r.next.trim() !== r.now.trim() && !rejected.includes(`${r.key}:${r.next}`),
  );

  return (
    <div className="ga-card ga-suggest" aria-live="polite">
      <h3>Suggestions</h3>
      <p className="ga-muted">
        Worked out from your article text. Nothing is changed until you press Accept. These are
        ideas, not a promise of ranking, and no search volume is shown.
      </p>
      {rows.length === 0 ? (
        <p className="ga-info">No suggestions right now. Write more of the article to get some.</p>
      ) : (
        <ul className="ga-list">
          {rows.map((r) => (
            <li key={r.key}>
              <span>
                <strong>{r.label}</strong>
                <br />
                {r.now && <small className="ga-muted">Now: {r.now}</small>}
                {r.now && <br />}
                <span>{r.next}</span>
              </span>
              <span className="ga-actions">
                <button type="button" className="ga-btn ga-small" onClick={() => onAccept(r.patch)}>
                  Accept
                </button>
                <button
                  type="button"
                  className="ga-btn ga-small"
                  onClick={() => setRejected((x) => [...x, `${r.key}:${r.next}`])}
                >
                  Reject
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

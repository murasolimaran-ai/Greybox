import { Link } from "@tanstack/react-router";

import { LANGUAGE_NAMES, type Language } from "@/blog/types";

/** Shown above a translation: where it comes from and what is not translated yet. */
export function TranslationNotice({
  original,
  copied,
  untranslatedBody,
  onCopyBody,
}: {
  original: { id: string; title: string; language: Language };
  copied: string[];
  untranslatedBody: boolean;
  /** Missing when there is nothing to copy, or it would replace a published article. */
  onCopyBody: (() => void) | null;
}) {
  const from = LANGUAGE_NAMES[original.language];
  return (
    <section
      className={copied.length || untranslatedBody ? "ga-info ga-warn" : "ga-info"}
      aria-label="Translation"
    >
      <p>
        Translation of the {from} article:{" "}
        <Link to="/admin/posts/$id/edit" params={{ id: original.id }}>
          {original.title || "Untitled"}
        </Link>
      </p>
      {copied.length > 0 && (
        <p>
          Copied from the {from} version and still to be translated: {copied.join(", ")}.
        </p>
      )}
      {untranslatedBody && (
        <p>
          <strong>Untranslated:</strong> the article body is still the {from} original.
        </p>
      )}
      {onCopyBody && (
        <div className="ga-actions">
          <button type="button" className="ga-btn ga-small" onClick={onCopyBody}>
            Copy original HTML as a starting template
          </button>
          <span>It is not translated.</span>
        </div>
      )}
    </section>
  );
}

import { useEffect, useState } from "react";

import { ErrorBox } from "@/admin/components/ui";
import { previewArticle } from "@/admin/server/admin.functions";
import type { Processed } from "@/blog/server/sanitize";
import { ARTICLE_CSS } from "@/blog/styles/article-css";

const SIZES = { Desktop: "100%", Tablet: "768px", Mobile: "390px" } as const;
const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/**
 * Shows the server-sanitised result inside a sandboxed frame: no scripts, and no
 * access to the admin session.
 */
export function Preview({
  title,
  sourceHtml,
  sourceCss,
  initialSize = "Desktop",
}: {
  title: string;
  sourceHtml: string;
  sourceCss: string;
  initialSize?: keyof typeof SIZES;
}) {
  const [size, setSize] = useState<keyof typeof SIZES>(initialSize);
  const [result, setResult] = useState<Processed | null>(null);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      previewArticle({ data: { sourceHtml, sourceCss } })
        .then((r) => {
          setResult(r);
          setError(null);
        })
        .catch(setError);
    }, 400);
    return () => clearTimeout(timer);
  }, [sourceHtml, sourceCss]);

  const document = result
    ? `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base target="_blank"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter&family=Source+Serif+4:wght@400;600;700&display=swap"><style>*{margin:0;padding:0;box-sizing:border-box}body{background:#fff;padding:20px}main{max-width:760px;margin:auto}h1{font:700 clamp(1.9rem,5vw,3rem)/1.15 "Source Serif 4",Georgia,serif;color:#171B2D;margin-bottom:28px}table{border-spacing:0}${ARTICLE_CSS}${result.css}</style></head><body><main><h1>${escape(title)}</h1><div class="gb-article">${result.html}</div></main></body></html>`
    : "";

  return (
    <>
      <div className="ga-tabs" role="group" aria-label="Preview size">
        {(Object.keys(SIZES) as (keyof typeof SIZES)[]).map((name) => (
          <button
            type="button"
            key={name}
            aria-pressed={size === name}
            onClick={() => setSize(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <ErrorBox error={error} />
      {result?.warnings.map((w) => (
        <p key={w} className="ga-info ga-warn">
          {w}
        </p>
      ))}
      <iframe
        className="ga-preview"
        title="Article preview"
        sandbox=""
        srcDoc={document}
        style={{ width: SIZES[size] }}
      />
    </>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

import { NewPost } from "@/admin/editor/PostEditor";

type Search = { step?: number; group?: string; lang?: "en" | "tl"; draft?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/admin/_panel/posts/create")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): Search => {
    const step = Number(s["step"]);
    const draft = s["draft"];
    return {
      ...(step >= 1 && step <= 7 ? { step } : {}),
      ...(typeof s["group"] === "string" ? { group: s["group"] } : {}),
      ...(s["lang"] === "en" || s["lang"] === "tl" ? { lang: s["lang"] } : {}),
      ...(typeof draft === "string" && UUID.test(draft) ? { draft } : {}),
    };
  },
  component: Page,
});

function Page() {
  const { step = 1, group, lang = "en", draft } = Route.useSearch();
  const navigate = Route.useNavigate();

  // The draft gets its id before anything is saved, so retries cannot copy it.
  useEffect(() => {
    if (!draft) {
      void navigate({ search: (s) => ({ ...s, draft: crypto.randomUUID() }), replace: true });
    }
  }, [draft, navigate]);

  if (!draft) return null;
  return (
    <NewPost
      key={draft}
      id={draft}
      step={step}
      onStep={(next) => void navigate({ search: (s) => ({ ...s, step: next }) })}
      language={lang}
      groupId={group ?? null}
      // Kept in the address, so a refresh before the first save keeps the choice.
      onLanguage={(next) => void navigate({ search: (s) => ({ ...s, lang: next }), replace: true })}
    />
  );
}

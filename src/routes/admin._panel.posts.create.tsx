import { createFileRoute } from "@tanstack/react-router";

import { PostEditor } from "@/admin/editor/PostEditor";

type Search = { step?: number; group?: string; lang?: "en" | "tl" };

export const Route = createFileRoute("/admin/_panel/posts/create")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): Search => {
    const step = Number(s["step"]);
    return {
      ...(step >= 1 && step <= 7 ? { step } : {}),
      ...(typeof s["group"] === "string" ? { group: s["group"] } : {}),
      ...(s["lang"] === "en" || s["lang"] === "tl" ? { lang: s["lang"] } : {}),
    };
  },
  component: Page,
});

function Page() {
  const { step = 1, group, lang = "en" } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <PostEditor
      key={`${group}-${lang}`}
      post={null}
      step={step}
      onStep={(next) => void navigate({ search: (s) => ({ ...s, step: next }) })}
      language={lang}
      groupId={group ?? null}
    />
  );
}

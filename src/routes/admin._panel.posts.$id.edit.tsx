import { createFileRoute } from "@tanstack/react-router";

import { EditPost } from "@/admin/editor/PostEditor";

export const Route = createFileRoute("/admin/_panel/posts/$id/edit")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { step?: number } => {
    const step = Number(s["step"]);
    return step >= 1 && step <= 7 ? { step } : {};
  },
  component: Page,
});

function Page() {
  const { id } = Route.useParams();
  const { step = 1 } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <EditPost id={id} step={step} onStep={(next) => void navigate({ search: { step: next } })} />
  );
}

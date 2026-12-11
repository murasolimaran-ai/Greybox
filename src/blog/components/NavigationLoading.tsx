import { useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import { ArticleSkeleton, CardSkeletons, PageLoader } from "./Loader";

/** True once `active` has stayed true for `ms`. Quick loads show nothing. */
function useAfter(active: boolean, ms: number) {
  const [passed, setPassed] = useState(false);
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setPassed(true), ms);
    return () => {
      clearTimeout(timer);
      setPassed(false);
    };
  }, [active, ms]);
  return active && passed;
}

/**
 * Keeps the header and footer while the next page loads. A new page gets a
 * skeleton; a new tab or page number keeps the content under the spinner.
 */
export function NavigationLoading({ children }: { children: ReactNode }) {
  const router = useRouter();
  const loading = useRouterState({ select: (s) => s.isLoading });
  const to = useRouterState({ select: (s) => s.location.pathname });
  const from = useRouterState({ select: (s) => s.resolvedLocation?.pathname });
  const slow = useAfter(loading, 300);
  const stuck = useAfter(loading, 15_000);

  const blog = to === "/blog" || to.startsWith("/blog/");
  const skeleton = slow && blog && from !== to;

  return (
    <>
      {slow && blog && !stuck && <PageLoader variant="float" />}
      {stuck && (
        <div className="gb-empty gb-stuck" role="alert">
          <p>This is taking longer than usual.</p>
          <button
            type="button"
            className="gb-button gb-button-primary"
            onClick={() => window.location.assign(router.state.location.href)}
          >
            Retry
          </button>
        </div>
      )}
      {skeleton && !stuck && <Skeleton path={to} />}
      <div hidden={skeleton}>{children}</div>
    </>
  );
}

function Skeleton({ path }: { path: string }) {
  if (/^\/blog\/(en|tl)\/./.test(path)) return <ArticleSkeleton />;
  if (/^\/blog(\/(en|tl)\/?|\/category\/.*)?$/.test(path)) return <CardSkeletons />;
  return null;
}

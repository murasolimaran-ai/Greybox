import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import { InlineLoader } from "@/blog/components/Loader";
import { BlogLayout, homeSearch, langSearch } from "@/blog/layouts/BlogLayout";
import type { Language } from "@/blog/types";
import { addressLanguage } from "@/blog/utils/language";

/** The language of the address, for pages that have no loaded data. */
function useLang(): Language {
  return useRouterState({
    select: (s) =>
      addressLanguage(s.location.pathname, (s.location.search as { lang?: string }).lang),
  });
}

function Message({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="gb-error">
      <img src="/greybox-logo-192.png" alt="GreyBox Blog" width="56" height="56" />
      <h1>{title}</h1>
      {children}
    </div>
  );
}

export function BlogNotFound() {
  const lang = useLang();
  return (
    <BlogLayout lang={lang}>
      <Message title="404">
        <p>The page you're looking for could not be found.</p>
        <p className="gb-error-actions">
          <Link to="/blog" search={homeSearch(lang)} className="gb-button gb-button-primary">
            Go to Homepage
          </Link>
          <Link to="/blog/categories" search={langSearch(lang)} className="gb-button">
            Browse Categories
          </Link>
        </p>
      </Message>
    </BlogLayout>
  );
}

/** Server and network failures. Never shows what actually went wrong inside. */
export function BlogError({ error, reset }: { error: unknown; reset: () => void }) {
  const lang = useLang();
  const router = useRouter();
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    console.error(error);
    // A request that never reached the server says so in one of these ways.
    const unreached =
      error instanceof TypeError && /failed to fetch|networkerror|load failed/i.test(error.message);
    setOffline(navigator.onLine === false || unreached);
  }, [error]);

  const retry = async () => {
    setBusy(true);
    await router.invalidate();
    setBusy(false);
    reset();
  };

  return (
    <BlogLayout lang={lang}>
      <Message title={offline ? "Connection problem" : "Something went wrong"}>
        <p role="alert">
          {offline
            ? "We could not reach the server. Check your internet connection and try again."
            : "The server could not load this page. Please try again in a moment."}
        </p>
        <p className="gb-error-actions">
          <button type="button" className="gb-button gb-button-primary" onClick={retry}>
            {busy ? <InlineLoader label="Retrying" /> : "Retry"}
          </button>
          <Link to="/blog" search={homeSearch(lang)} className="gb-button">
            Home
          </Link>
        </p>
      </Message>
    </BlogLayout>
  );
}

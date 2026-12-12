import { redirect } from "@tanstack/react-router";

import { getList } from "@/blog/server/public.functions";
import { LANGUAGE_NAMES, type Language } from "@/blog/types";
import { blogHead } from "@/blog/utils/head";
import { breadcrumbSchema } from "@/lib/seo";
import type { ListSearch } from "./ListScreen";

export async function loadList(lang: Language, search: ListSearch, category: string | null) {
  const data = await getList({
    data: { lang, q: search.q ?? "", category, page: search.page ?? 1 },
  });
  if (!data) throw redirect({ to: "/blog" });
  return data;
}

export const listHead = (lang: Language, search: ListSearch) =>
  blogHead({
    title: `${LANGUAGE_NAMES[lang]} Articles | GreyBox Blog`,
    description: `${LANGUAGE_NAMES[lang]} articles from GreyBox on websites, software and technology.`,
    path: `/blog/${lang}`,
    noindex: Boolean(search.q || search.page),
    jsonLd: [
      breadcrumbSchema([
        { name: "Home", path: "/" },
        { name: "Blog", path: "/blog" },
        { name: `${LANGUAGE_NAMES[lang]} articles`, path: `/blog/${lang}` },
      ]),
    ],
  });

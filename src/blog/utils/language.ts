import type { Language } from "@/blog/types";

/** The language an address asks for. /blog itself opens in Tanglish. */
export function addressLanguage(pathname: string, lang: string | undefined): Language {
  if (pathname.startsWith("/blog/tl") || lang === "tl") return "tl";
  return /^\/blog\/?$/.test(pathname) && lang !== "en" ? "tl" : "en";
}

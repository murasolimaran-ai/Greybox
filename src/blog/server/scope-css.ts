import postcss from "postcss";

const SCOPE = ".gb-article";
const KEPT_AT_RULES = new Set([
  "media",
  "supports",
  "container",
  "keyframes",
  "font-face",
  "layer",
]);
const SITE_FONTS = /^["']?(inter|source serif 4|space grotesk|jetbrains mono)["']?$/i;

/** Prefix one selector so it can only match inside the article. */
function scopeSelector(selector: string): string | null {
  const rest = selector.trim().replace(/^((:root|html|body)(?![\w-])\s*>?\s*)+/i, "");
  if (!rest) return SCOPE;
  // A leading sibling combinator would reach the page around the article.
  if (/^[+~]/.test(rest)) return null;
  return `${SCOPE} ${rest}`;
}

const unsafeUrl = (value: string) =>
  [...value.matchAll(/url\(\s*['"]?([^'")]*)/gi)].some(
    (m) => !/^(https:\/\/|\/(?!\/)|#)/i.test(m[1]!),
  );

export function scopeCss(source: string): { css: string; error: boolean } {
  if (!source.trim()) return { css: "", error: false };
  let root: postcss.Root;
  try {
    root = postcss.parse(source);
  } catch {
    return { css: "", error: true };
  }

  root.walkComments((comment) => {
    comment.remove();
  });
  root.walkAtRules((rule) => {
    const name = rule.name.toLowerCase().replace(/^-\w+-/, "");
    if (!KEPT_AT_RULES.has(name)) {
      rule.remove();
    } else if (name === "font-face") {
      rule.walkDecls("font-family", (decl) => {
        if (SITE_FONTS.test(decl.value.trim())) rule.remove();
      });
    }
  });
  root.walkDecls((decl) => {
    const prop = decl.prop.toLowerCase();
    const value = decl.value.toLowerCase();
    if (
      (prop === "position" && /fixed|sticky/.test(value)) ||
      prop === "behavior" ||
      prop === "-moz-binding" ||
      value.includes("expression(") ||
      value.includes("javascript:") ||
      (value.includes("\\") && value.includes("url")) ||
      unsafeUrl(decl.value)
    ) {
      decl.remove();
    }
  });
  root.walkRules((rule) => {
    const parent = rule.parent;
    if (parent?.type === "atrule" && /keyframes$/i.test((parent as postcss.AtRule).name)) return;
    const selectors = rule.selectors.map(scopeSelector).filter((s): s is string => s !== null);
    if (selectors.length) rule.selectors = selectors;
    else rule.remove();
  });

  // Never allow the stylesheet to close its own <style> element.
  return { css: root.toString().replace(/<\//g, "<\\/"), error: false };
}

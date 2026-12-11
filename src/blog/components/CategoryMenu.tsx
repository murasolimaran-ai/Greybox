import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronDown, LayoutGrid } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent } from "react";

import { CategoryIcon } from "@/blog/components/icons";
import type { Category, Language } from "@/blog/types";

/**
 * Opens on mouse hover or on click and tap. "hover" is kept apart from "click" so
 * that a click on an already hovered menu keeps it open instead of shutting it.
 */
export function CategoryMenu({
  lang,
  categories,
  onSelect,
}: {
  lang: Language;
  categories: Category[];
  onSelect: () => void;
}) {
  const [state, setState] = useState<"closed" | "hover" | "click">("closed");
  const open = state !== "closed";
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const search = lang === "tl" ? { lang: "tl" as const } : {};

  useEffect(() => setState("closed"), [pathname]);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    const outside = (event: globalThis.PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setState("closed");
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setState("closed");
      button.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const enter = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(timer.current);
    setState((s) => (s === "closed" ? "hover" : s));
  };
  const leave = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    // A short wait, so brushing past the edge does not make the menu flicker.
    timer.current = setTimeout(() => setState("closed"), 180);
  };
  const select = () => {
    clearTimeout(timer.current);
    setState("closed");
    onSelect();
  };

  return (
    <div
      className="gb-drop"
      ref={root}
      onPointerEnter={enter}
      onPointerLeave={leave}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next && !event.currentTarget.contains(next)) setState("closed");
      }}
    >
      <button
        type="button"
        ref={button}
        aria-expanded={open}
        aria-controls="gb-categories"
        data-on={pathname.startsWith("/blog/categor") || undefined}
        onClick={() => setState((s) => (s === "click" ? "closed" : "click"))}
      >
        Categories <ChevronDown size={15} aria-hidden />
      </button>
      {/* Always in the page, so search engines can follow the category links. */}
      <div id="gb-categories" hidden={!open}>
        <Link
          to="/blog"
          search={lang === "en" ? { lang: "en" as const } : {}}
          onClick={select}
          data-on={pathname === "/blog" || undefined}
        >
          <LayoutGrid size={16} aria-hidden /> All Categories
        </Link>
        {categories.map((c) => (
          <Link
            key={c.slug}
            to="/blog/category/$slug"
            params={{ slug: c.slug }}
            search={search}
            onClick={select}
            data-on={pathname === `/blog/category/${c.slug}` || undefined}
          >
            <CategoryIcon name={c.icon} size={16} /> {c.name}
          </Link>
        ))}
      </div>
    </div>
  );
}

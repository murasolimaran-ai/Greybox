import { Link, useRouterState } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Github,
  Linkedin,
  Mail,
  Menu,
  MessageCircle,
  Phone,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { CONTACT } from "@/lib/contact";

const navItems = [
  ["Home", "/"],
  ["Work", "/work"],
  ["Services", "/services"],
  ["About", "/about"],
  ["Blog", "/blog"],
  ["Contact", "/contact"],
] as const;

export function SiteLayout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const closeMenu = () => {
    setMenuOpen(false);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-ink text-bone selection:bg-cobalt/30">

      {/* ================================================================ */}
      {/* HEADER / NAVIGATION                                             */}
      {/* ================================================================ */}

      <header>
        <nav
          className="sticky top-0 z-40 rounded-b-[25px] border-b border-bone/10 bg-ink/80 backdrop-blur-xl"
          aria-label="Main navigation"
        >
          <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 sm:px-6 lg:px-8">

            {/* LOGO */}
            <Link
              to="/"
              className="flex items-center gap-4 text-xl font-semibold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
              onClick={closeMenu}
              aria-label="Greybox home"
            >
              <img
                src="/greybox-logo-192.png"
                alt="Greybox logo"
                width="40"
                height="40"
                className="size-9 rounded-xl"
              />

              <span>
                Greybox<span className="text-cobalt">.</span>
              </span>
            </Link>

            {/* DESKTOP NAV */}
            <div className="hidden items-center gap-8 text-sm text-bone-2 lg:flex">
              {navItems.map(([label, to]) => (
                <Link
                  key={to}
                  to={to}
                  className={`transition hover:text-bone ${
                    pathname === to ? "text-cobalt" : ""
                  }`}
                >
                  {label}
                </Link>
              ))}

              {pathname === "/" && (
                <a href="#faq" className="transition hover:text-bone">
                  FAQ
                </a>
              )}
            </div>

            {/* DESKTOP CTA + MOBILE MENU */}
            <div className="flex items-center gap-3">
              <Link
                to="/contact"
                className="hidden h-12 items-center gap-2 rounded-xl border border-bone/15 px-5 text-sm transition hover:border-cobalt/50 hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt lg:inline-flex"
              >
                Start a project
                <ArrowUpRight size={16} />
              </Link>

              <button
                type="button"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
                className="grid size-11 place-items-center rounded-xl border border-bone/15 transition hover:border-cobalt/50 hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt lg:hidden"
              >
                {menuOpen ? (
                  <X size={18} />
                ) : (
                  <Menu size={18} />
                )}
              </button>
            </div>
          </div>
        </nav>

        {/* ============================================================ */}
        {/* MOBILE MENU                                                   */}
        {/* ============================================================ */}

        <div
          className={`fixed inset-0 z-50 transition ${
            menuOpen
              ? "pointer-events-auto visible"
              : "pointer-events-none invisible"
          }`}
          aria-hidden={!menuOpen}
        >
          {/* BACKDROP */}
          <button
            type="button"
            aria-label="Close menu"
            onClick={closeMenu}
            className="absolute inset-0 bg-ink/70 backdrop-blur-sm"
          />

          {/* DRAWER */}
          <aside
            className={`absolute right-0 top-0 flex h-full w-[min(88vw,420px)] flex-col border-l border-bone/10 bg-ink px-7 py-6 transition-transform duration-300 ${
              menuOpen
                ? "translate-x-0"
                : "translate-x-full"
            }`}
          >
            {/* DRAWER HEADER */}
            <div className="flex items-center justify-between border-b border-bone/10 pb-6">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-bone-2">
                Navigation
              </span>

              <button
                type="button"
                aria-label="Close navigation"
                onClick={closeMenu}
                className="grid size-11 place-items-center rounded-xl border border-bone/15 transition hover:border-cobalt/50 hover:text-cobalt"
              >
                <X size={18} />
              </button>
            </div>

            {/* MOBILE LINKS */}
            <div className="flex flex-1 flex-col justify-center gap-5">

              <MobileNavLink
                to="/"
                label="Home"
                active={pathname === "/"}
                onClick={closeMenu}
              />

              <MobileNavLink
                to="/work"
                label="Work"
                active={pathname === "/work"}
                onClick={closeMenu}
              />

              <MobileNavLink
                to="/services"
                label="Services"
                active={pathname === "/services"}
                onClick={closeMenu}
              />

              <MobileNavLink
                to="/about"
                label="About"
                active={pathname === "/about"}
                onClick={closeMenu}
              />


              <MobileNavLink
                to="/blog"
                label="Blog"
                active={pathname.startsWith("/blog")}
                onClick={closeMenu}
              />

              <MobileNavLink
                to="/contact"
                label="Contact"
                active={pathname === "/contact"}
                onClick={closeMenu}
              />

              {pathname === "/" && (
                <a
                  href="#faq"
                  onClick={closeMenu}
                  className="text-3xl font-semibold tracking-tight transition hover:text-cobalt"
                >
                  FAQ
                </a>
              )}
            </div>

            {/* MOBILE CTA */}
            <Link
              to="/contact"
              onClick={closeMenu}
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-cobalt font-medium text-ink transition hover:bg-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
            >
              Start a project
              <ArrowUpRight size={16} />
            </Link>
          </aside>
        </div>
      </header>

      {/* ================================================================ */}
      {/* PAGE CONTENT                                                     */}
      {/* ================================================================ */}

      <main>{children}</main>

      {/* ================================================================ */}
      {/* COMMON FOOTER                                                    */}
      {/* ================================================================ */}

      <Footer />

      {/* ================================================================ */}
      {/* FLOATING WHATSAPP                                                */}
      {/* ================================================================ */}

      <a
        href={CONTACT.whatsappUrl}
        target="_blank"
        rel="noreferrer"
        aria-label="Start a project with Greybox on WhatsApp"
        className="fixed bottom-5 right-5 z-30 grid size-12 place-items-center rounded-full bg-cobalt text-ink shadow-lg shadow-cobalt/20 transition hover:-translate-y-1 hover:bg-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
      >
        <MessageCircle size={20} />
      </a>
      <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Go to top" className="fixed bottom-20 right-5 z-30 grid size-11 place-items-center rounded-full border border-bone/15 bg-ink text-bone shadow-lg transition hover:border-cobalt hover:text-cobalt"><ArrowUpRight size={18} className="-rotate-45" /></button>
    </div>
  );
}

/* ====================================================================== */
/* MOBILE NAV LINK                                                        */
/* ====================================================================== */

function MobileNavLink({
  to,
  label,
  active,
  onClick,
}: {
  to:
    | "/"
    | "/work"
    | "/services"
    | "/about"
    | "/blog"
    | "/contact";
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={`text-3xl font-semibold tracking-tight transition hover:text-cobalt ${
        active ? "text-cobalt" : "text-bone"
      }`}
    >
      {label}
    </Link>
  );
}

/* ====================================================================== */
/* FOOTER COLUMN */
/* ====================================================================== */

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: readonly [string, string][];
}) {
  return (
    <div className="min-w-0">
      {/* COLUMN HEADING */}
      <div className="flex min-h-5 items-center gap-2">
        <span aria-hidden="true" className="h-4 w-0.5 shrink-0 rounded-full bg-cobalt" />
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-bone">{title}</span>
      </div>

      {/* LINKS */}
      <nav className="mt-4 space-y-0.5" aria-label={`${title} links`}>
        {links.map(([label, href]) => (
          <Link
            key={`${label}-${href}`}
            to={href}
            className="flex min-h-10 items-center text-sm leading-relaxed text-bone-2 transition-colors duration-200 hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
          >
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

/* ====================================================================== */
/* FOOTER */
/* ====================================================================== */

function Footer() {
  return (
    <footer className="overflow-hidden border-t border-bone/10 bg-black">
      {/* MAIN FOOTER */}
      <div className="mx-auto grid max-w-[1200px] grid-cols-2 gap-x-5 gap-y-10 px-4 py-12 sm:gap-x-8 sm:px-6 sm:py-14 md:grid-cols-4 md:gap-y-12 lg:grid-cols-6 lg:px-8">
        {/* BRAND */}
        <div className="col-span-2 min-w-0 md:col-span-4 lg:col-span-2">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center text-xl font-semibold text-bone transition-colors duration-200 hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
          >
            Greybox<span className="text-cobalt">.</span>
          </Link>

          {/* DESCRIPTION */}
          <p className="mt-3 max-w-sm text-base leading-relaxed text-bone-2">
            Web design and development for businesses that want to move forward.
          </p>

          {/* LOCATION */}
          <p className="mt-5 text-sm text-bone-2">
            Chennai, India · Working remotely
          </p>

          {/* CTA */}
          <Link
            to="/contact"
            className="group glass-panel mt-7 flex min-h-28 w-full items-center justify-between gap-4 rounded-xl p-5 transition-colors duration-200 hover:border-cobalt/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt sm:min-h-30 sm:p-6"
          >
            <span className="min-w-0">
              <span className="block text-base font-medium text-bone">
                Let&apos;s build your next project
              </span>
              <span className="mt-2 block max-w-sm text-sm leading-relaxed text-bone-2">
                Turn your ideas into a modern digital experience.
              </span>
            </span>

            <span className="grid size-11 shrink-0 place-items-center rounded-lg border border-bone/10 text-bone-2 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:border-cobalt/40 group-hover:text-cobalt">
              <ArrowUpRight size={19} />
            </span>
          </Link>
        </div>

        {/* SERVICES */}
        <div className="col-span-1 min-w-0 md:col-span-2 lg:col-span-1">
          <FooterColumn
            title="Services"
            links={[
              ["Business Website Development", "/services/business-website-development"],
              ["E-Commerce Website Development", "/services/ecommerce-website-development"],
              ["Custom Software (ERP, CRM, POS)", "/services/custom-software-development"],
              ["Web Application Development", "/services/web-application-development"],
              ["Website Redesign", "/services/website-redesign"],
              ["Landing Page Development", "/services/landing-page-development"],
            ]}
          />
        </div>

        {/* QUICK LINKS */}
        <div className="col-span-1 min-w-0 md:col-span-2 lg:col-span-1">
          <FooterColumn
            title="Quick Links"
            links={[
              ["Home", "/"],
              ["Work", "/work"],
              ["Services", "/services"],
              ["Blog", "/blog"],
              ["About", "/about"],
              ["Start a project", "/contact"],
            ]}
          />
        </div>

        {/* CONTACT */}
        <div className="col-span-1 min-w-0 md:col-span-2 lg:col-span-1">
          <div className="flex min-h-5 items-center gap-2">
            <span aria-hidden="true" className="h-4 w-0.5 shrink-0 rounded-full bg-cobalt" />
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-bone">
              Contact
            </span>
          </div>

          <div className="mt-4 space-y-0.5 text-sm text-bone-2">
            {/* PHONE */}
            <a
              href={`tel:${CONTACT.rokith.phoneNumber}`}
              className="flex min-h-10 min-w-0 items-center gap-2 transition-colors duration-200 hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
            >
              <Phone size={16} className="shrink-0" />
              <span>Call us</span>
            </a>

            {/* WHATSAPP */}
            <a
              href={CONTACT.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-10 min-w-0 items-center gap-2 transition-colors duration-200 hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
            >
              <MessageCircle size={16} className="shrink-0" />
              <span>Chat on WhatsApp</span>
            </a>

            {/* EMAIL */}
            <a
              href={`mailto:${CONTACT.email}`}
              className="flex min-h-10 min-w-0 items-center gap-2 transition-colors duration-200 hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
            >
              <Mail size={16} className="shrink-0" />
              <span>Email us</span>
            </a>
          </div>
        </div>

        {/* FOLLOW */}
        <div className="col-span-1 min-w-0 md:col-span-2 lg:col-span-1">
          <div className="flex min-h-5 items-center gap-2">
            <span aria-hidden="true" className="h-4 w-0.5 shrink-0 rounded-full bg-cobalt" />
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-bone">
              Follow
            </span>
          </div>

          {/* SOCIAL ICONS */}
          <div className="mt-4 flex flex-wrap gap-3">
            <SocialIcon
              href="https://github.com"
              label="GitHub"
              icon={<Github size={16} />}
            />
            <SocialIcon
              href="https://linkedin.com"
              label="LinkedIn"
              icon={<Linkedin size={16} />}
            />
          </div>
        </div>
      </div>

      {/* BOTTOM BAR */}
      <div className="border-t border-bone/10">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-3 px-4 py-6 text-center font-mono text-xs leading-relaxed text-bone-2 sm:px-6 md:grid-cols-3 md:items-center md:text-left lg:px-8">
          {/* COPYRIGHT */}
          <span className="min-w-0">
            © 2026 Greybox. All rights reserved.
          </span>

          {/* LEGAL LINKS */}
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 md:justify-center">
            <Link
              to="/privacy-policy"
              className="inline-flex min-h-10 items-center transition-colors duration-200 hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
            >
              Privacy Policy
            </Link>
            <Link
              to="/terms-and-conditions"
              className="inline-flex min-h-10 items-center transition-colors duration-200 hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
            >
              Terms and Conditions
            </Link>
          </div>

          {/* DESIGNED BY */}
          <span className="text-center md:text-right">
            Designed by{" "}
            <span className="text-bone">
              Greybox<span className="text-cobalt">.</span>
            </span>
          </span>
        </div>
      </div>
    </footer>
  );
}

/* ====================================================================== */
/* SOCIAL ICON */
/* ====================================================================== */

function SocialIcon({
  href,
  label,
  icon,
}: {
  href: string;
  label: string;
  icon: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="grid size-11 shrink-0 place-items-center rounded-lg border border-bone/10 text-bone-2 transition-all duration-200 hover:border-cobalt/50 hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
    >
      {icon}
    </a>
  );
}
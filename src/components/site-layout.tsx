import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowRight, ArrowUp, Mail, Menu, MessageCircle, Phone, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { rememberPage } from "@/enquiry/source";
import { CONTACT } from "@/lib/contact";
import { CurveTop, FooterShapes } from "./curves";

const navItems = [
  ["Home", "/"],
  ["Work", "/work"],
  ["Services", "/services"],
  ["About", "/about"],
  ["Blog", "/blog"],
  ["Contact", "/contact"],
] as const;

const isCurrent = (pathname: string, to: string) =>
  to === "/"
    ? pathname === "/"
    : pathname.startsWith(to) || (to === "/work" && pathname.startsWith("/projects"));

const icon = { size: 18, strokeWidth: 1.75, "aria-hidden": true, className: "shrink-0" } as const;

export function SiteLayout({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  useEffect(() => rememberPage(pathname), [pathname]);

  return (
    <div className="min-h-screen overflow-x-clip bg-ink text-bone selection:bg-cobalt/30">
      <a
        href="#main"
        className="absolute left-4 top-2 z-[60] -translate-y-20 rounded-full bg-cobalt px-4 py-3 font-medium text-ink focus:translate-y-0"
      >
        Skip to content
      </a>
      <Header pathname={pathname} />
      <main id="main">{children}</main>
      <Footer />
      <FloatingButtons key={pathname} />
    </div>
  );
}

/* ====================================================================== */
/* HEADER                                                                 */
/* ====================================================================== */

function Header({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", escape);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <>
      <header className="sticky top-0 z-40 rounded-b-2xl border-b border-border bg-ink/85 backdrop-blur-xl">
        <nav
          className="page flex h-18 items-center justify-between gap-4"
          aria-label="Main navigation"
        >
          <Link
            to="/"
            className="focus-ring flex min-h-11 items-center gap-3 rounded-lg text-xl font-semibold tracking-tight"
            aria-label="Greybox home"
          >
            <img
              src="/greybox-logo-192.png"
              alt="Greybox logo"
              width="40"
              height="40"
              className="size-9 rounded-lg"
            />
            <span>
              Greybox<span className="text-cobalt">.</span>
            </span>
          </Link>

          <div className="hidden items-center gap-1 lg:flex">
            {navItems.map(([label, to]) => (
              <Link
                key={to}
                to={to}
                aria-current={isCurrent(pathname, to) ? "page" : undefined}
                className="focus-ring relative inline-flex h-11 items-center rounded-lg px-3.5 text-[15px] text-bone-2 transition-colors hover:text-bone aria-[current=page]:font-medium aria-[current=page]:text-bone aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-3.5 aria-[current=page]:after:bottom-1 aria-[current=page]:after:h-0.5 aria-[current=page]:after:rounded-full aria-[current=page]:after:bg-cobalt"
              >
                {label}
              </Link>
            ))}
            {pathname === "/" && (
              <a
                href="#faq"
                className="focus-ring inline-flex h-11 items-center rounded-lg px-3.5 text-[15px] text-bone-2 transition-colors hover:text-bone"
              >
                FAQ
              </a>
            )}
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/contact"
              className="focus-ring inline-flex h-11 items-center whitespace-nowrap rounded-full border border-border-strong px-4 text-[15px] font-medium transition-[color,background-color,border-color,box-shadow] duration-200 hover:border-cobalt/60 hover:text-cobalt sm:px-5"
            >
              Start a project
            </Link>
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen(true)}
              className="focus-ring grid size-11 place-items-center rounded-full border border-border-strong transition-colors hover:border-cobalt/60 hover:text-cobalt lg:hidden"
            >
              <Menu size={20} strokeWidth={1.75} aria-hidden />
            </button>
          </div>
        </nav>
      </header>

      {/* MOBILE MENU */}
      <div
        id="mobile-menu"
        inert={!open}
        className={`fixed inset-0 z-50 transition-[opacity,visibility] duration-200 lg:hidden ${open ? "visible opacity-100" : "invisible opacity-0"}`}
      >
        <button
          type="button"
          tabIndex={-1}
          aria-label="Close menu"
          onClick={close}
          className="absolute inset-0 bg-ink/70 backdrop-blur-sm"
        />
        <aside className="absolute right-0 top-0 flex h-full w-[min(88vw,400px)] flex-col overflow-y-auto border-l border-border bg-section px-6 pb-6">
          <div className="flex h-18 shrink-0 items-center justify-between border-b border-border">
            <span className="text-sm text-bone-2">Navigation</span>
            <button
              type="button"
              aria-label="Close navigation"
              onClick={close}
              className="focus-ring grid size-11 place-items-center rounded-full border border-border-strong transition-colors hover:border-cobalt/60 hover:text-cobalt"
            >
              <X size={20} strokeWidth={1.75} aria-hidden />
            </button>
          </div>

          <div className="flex-1 divide-y divide-border py-2">
            {navItems.map(([label, to]) => (
              <Link
                key={to}
                to={to}
                onClick={close}
                aria-current={isCurrent(pathname, to) ? "page" : undefined}
                className="focus-ring flex min-h-14 items-center text-xl font-medium transition-colors hover:text-cobalt aria-[current=page]:text-cobalt"
              >
                {label}
              </Link>
            ))}
            {pathname === "/" && (
              <a
                href="#faq"
                onClick={close}
                className="focus-ring flex min-h-14 items-center text-xl font-medium transition-colors hover:text-cobalt"
              >
                FAQ
              </a>
            )}
          </div>

          <Link
            to="/contact"
            onClick={close}
            className="focus-ring mt-4 flex h-12 shrink-0 items-center justify-center rounded-full bg-cobalt font-medium text-ink transition-[color,background-color,border-color,box-shadow] duration-200 hover:bg-accent-hover"
          >
            Start a project
          </Link>
        </aside>
      </div>
    </>
  );
}

/* ====================================================================== */
/* FLOATING BUTTONS                                                       */
/* ====================================================================== */

/** They step aside while the enquiry form is on screen: on a phone they would cover its fields. */
function FloatingButtons() {
  const [formInView, setFormInView] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const check = () => setScrolled(window.scrollY > window.innerHeight);
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);

  useEffect(() => {
    const form = document.getElementById("enquiry");
    if (!form) return;
    const observer = new IntersectionObserver(([entry]) =>
      setFormInView(entry?.isIntersecting ?? false),
    );
    observer.observe(form);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={`fixed bottom-5 right-4 z-30 grid gap-3 sm:right-5 ${formInView ? "invisible" : ""}`}
    >
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Go to top"
        className={`focus-ring grid size-12 place-items-center rounded-full border border-border-strong bg-ink-2 text-bone transition-colors hover:border-cobalt hover:text-cobalt ${scrolled && !formInView ? "" : "invisible"}`}
      >
        <ArrowUp size={20} strokeWidth={1.75} aria-hidden />
      </button>
      <a
        href={CONTACT.whatsappUrl}
        target="_blank"
        rel="noreferrer"
        aria-label="Start a project with Greybox on WhatsApp"
        className="focus-ring grid size-12 place-items-center rounded-full bg-cobalt text-ink transition-colors hover:bg-accent-hover"
      >
        <MessageCircle size={22} strokeWidth={1.75} aria-hidden />
      </a>
    </div>
  );
}

/* ====================================================================== */
/* FOOTER                                                                 */
/* ====================================================================== */

const footerLink =
  "focus-ring flex min-h-11 items-center gap-3 rounded text-[15px] leading-snug text-bone-2 transition-colors hover:text-cobalt lg:min-h-10";

const footerServices: readonly (readonly [string, string])[] = [
  ["Business Website Development", "/services/business-website-development"],
  ["E-Commerce Website Development", "/services/ecommerce-website-development"],
  ["Custom Software (ERP, CRM, POS)", "/services/custom-software-development"],
  ["Web Application Development", "/services/web-application-development"],
  ["Website Redesign", "/services/website-redesign"],
  ["Landing Page Development", "/services/landing-page-development"],
];

const quickLinks = [
  ["Home", "/"],
  ["Work", "/work"],
  ["Services", "/services"],
  ["Blog", "/blog"],
  ["About", "/about"],
  ["Start a project", "/contact"],
] as const;

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <h2 className="text-base font-semibold text-bone">{title}</h2>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function Footer() {
  return (
    <footer className="relative bg-[#05080e]">
      <CurveTop variant={1} fill="#05080e" />
      <FooterShapes />
      <div className="page relative grid gap-x-8 gap-y-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1.35fr_0.8fr_1.1fr] lg:gap-x-10 lg:py-20">
        {/* BRAND */}
        <div className="min-w-0">
          <Link
            to="/"
            aria-label="Greybox home"
            className="focus-ring inline-flex min-h-11 items-center gap-3 rounded-lg text-xl font-semibold tracking-tight"
          >
            <img
              src="/greybox-logo-192.png"
              alt=""
              width="40"
              height="40"
              loading="lazy"
              className="size-9 rounded-lg"
            />
            <span>
              Greybox<span className="text-cobalt">.</span>
            </span>
          </Link>
          <p className="mt-4 max-w-sm leading-relaxed text-bone-2">
            Web design and development for businesses that want to move forward.
          </p>
          <p className="mt-3 text-[15px] text-muted">Chennai, India · Working remotely</p>
          <Link
            to="/contact"
            className="focus-ring glass-panel glow-card mt-6 flex max-w-sm items-center justify-between gap-4 p-5"
          >
            <span className="min-w-0">
              <span className="block font-medium text-bone">
                Let&apos;s build your next project
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-bone-2">
                Turn your ideas into a modern digital experience.
              </span>
            </span>
            <ArrowRight size={20} strokeWidth={1.75} aria-hidden className="shrink-0 text-cobalt" />
          </Link>
        </div>

        <FooterColumn title="Services">
          <nav aria-label="Services links">
            {footerServices.map(([label, to]) => (
              <Link key={to} to={to} className={footerLink}>
                {label}
              </Link>
            ))}
          </nav>
        </FooterColumn>

        <FooterColumn title="Quick Links">
          <nav aria-label="Quick links">
            {quickLinks.map(([label, to]) => (
              <Link key={to} to={to} className={footerLink}>
                {label}
              </Link>
            ))}
          </nav>
        </FooterColumn>

        <FooterColumn title="Contact">
          {[CONTACT.rokith, CONTACT.murasolimaran].map((person) => (
            <a
              key={person.phoneNumber}
              href={`tel:${person.phoneNumber}`}
              aria-label={`Call ${person.name}, ${person.displayNumber}`}
              className={`${footerLink} tabular-nums`}
            >
              <Phone {...icon} /> {person.displayNumber}
            </a>
          ))}
          <a href={CONTACT.whatsappUrl} target="_blank" rel="noreferrer" className={footerLink}>
            <MessageCircle {...icon} /> Chat on WhatsApp
          </a>
          <a href={`mailto:${CONTACT.email}`} className={footerLink}>
            <Mail {...icon} /> {CONTACT.email}
          </a>
        </FooterColumn>
      </div>

      {/* BOTTOM BAR */}
      <div className="relative border-t border-border">
        <div className="page flex flex-col gap-x-8 gap-y-2 py-5 text-sm text-muted md:flex-row md:items-center md:justify-between max-[1340px]:pr-20">
          <p>© 2026 Greybox. All rights reserved.</p>
          <div className="flex flex-wrap gap-x-6">
            <Link
              to="/privacy-policy"
              className="focus-ring inline-flex min-h-11 items-center rounded transition-colors hover:text-cobalt"
            >
              Privacy Policy
            </Link>
            <Link
              to="/terms-and-conditions"
              className="focus-ring inline-flex min-h-11 items-center rounded transition-colors hover:text-cobalt"
            >
              Terms and Conditions
            </Link>
          </div>
          <p>
            Designed by{" "}
            <span className="text-bone">
              Greybox<span className="text-cobalt">.</span>
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Check,
  Code2,
  PanelsTopLeft,
  Monitor,
  PenTool,
  RefreshCw,
  Box,
} from "lucide-react";

import { SiteLayout } from "@/components/site-layout";
import { seoHead, breadcrumbSchema } from "@/lib/seo";

const services = [
  {
    number: "01",
    slug: "business-website-development",
    title: "Website Design & Development",
    description:
      "Modern, responsive websites designed around your brand, audience, and business goals.",
    features: [
      "Responsive across devices",
      "Clean and modern UI/UX",
      "Performance-focused",
      "SEO-ready foundation",
    ],
    icon: Monitor,
  },
  {
    number: "02",
    slug: "landing-page-development",
    title: "Landing Pages",
    description:
      "Focused pages built to communicate one clear message and guide visitors toward action.",
    features: [
      "Conversion-focused layout",
      "Responsive design",
      "Fast loading",
      "Clear call-to-action",
    ],
    icon: PanelsTopLeft,
  },
  {
    number: "03",
    slug: "web-application-development",
    title: "Web Applications",
    description:
      "Custom web applications built around your workflows, users, and product requirements.",
    features: [
      "Custom functionality",
      "Modern frontend",
      "API integration",
      "Scalable architecture",
    ],
    icon: Box,
  },
  {
    number: "04",
    slug: "business-website-development",
    title: "UI/UX Design",
    description: "Interfaces that make complex products easier to understand, navigate, and use.",
    features: [
      "User flows & structure",
      "Wireframes & prototypes",
      "Interface design",
      "Design systems",
    ],
    icon: PenTool,
  },
  {
    number: "05",
    slug: "website-redesign",
    title: "Website Redesign",
    description:
      "Refresh an outdated website with a cleaner structure, stronger visual hierarchy, and better user experience.",
    features: [
      "Visual refresh",
      "UX improvements",
      "Mobile optimization",
      "Performance improvements",
    ],
    icon: RefreshCw,
  },
  {
    number: "06",
    slug: "ecommerce-website-development",
    title: "E-Commerce Websites",
    description:
      "Online stores with clear product browsing, simple ordering flows, and fast mobile performance.",
    features: ["Product catalogue", "Cart & ordering flow", "Payment integrations", "Mobile-first speed"],
    icon: Box,
  },
  {
    number: "07",
    slug: "custom-software-development",
    title: "Custom Software (ERP, CRM, POS)",
    description:
      "Tailor-made business systems for billing, customers and operations, built around how your team actually works.",
    features: [
      "POS billing & inventory",
      "CRM & customer follow-ups",
      "ERP & operations workflows",
      "Any custom solution you need",
    ],
    icon: Code2,
  },
  {
    number: "08",
    slug: "web-application-development",
    title: "Custom Digital Experiences",
    description: "Unique digital experiences built when an off-the-shelf solution isn't enough.",
    features: [
      "Custom interactions",
      "Motion & animation",
      "Third-party integrations",
      "Tailored development",
    ],
    icon: Code2,
  },
] as const;

export const Route = createFileRoute("/services")({
  head: () =>
    seoHead({
      title: "Web Design & Development Services in Chennai | Greybox",
      description: "Greybox offers business website development, e-commerce, custom software (ERP, CRM, POS), web applications, website redesign and landing page development for businesses in Chennai and beyond.",
      path: "/services",
    jsonLd: [breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Services", path: "/services" }])],
    }),
  component: ServicesPage,
});

function ServicesPage() {
  return (
    <SiteLayout>
      {/* HERO */}
      <section className="border-b border-bone/10">
        <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-cobalt">
                Services
              </p>

              <h1 className="mt-5 max-w-3xl text-balance text-4xl font-semibold leading-[0.98] tracking-tight sm:text-5xl lg:text-6xl">
                Digital work built around your business.
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-relaxed text-bone-2 sm:text-lg">
                We design and build focused digital experiences, from concept to launch.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section>
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          {services.map((service) => (
            <ServiceRow key={service.number} service={service} />
          ))}
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="mx-auto max-w-[1200px] px-4 pb-16 pt-8 sm:px-6 sm:pb-20 lg:px-8">
        <div className="relative overflow-hidden rounded-xl border border-border-strong bg-ink-2/70 px-6 py-10 sm:px-8 lg:px-9 lg:py-12">
          {/* Glow */}
          <div className="pointer-events-none absolute -bottom-32 left-1/2 size-72 -translate-x-1/2 rounded-full bg-cobalt/20 blur-[100px]" />

          <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_auto]">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-cobalt">
                Let's build together
              </p>

              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                Have a project in mind?
              </h2>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-bone-2 sm:text-base">
                Tell us about your idea and we'll help you turn it into a focused, high-quality
                digital experience.
              </p>
            </div>

            <div>
              <Link
                to="/contact"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-cobalt px-6 text-sm font-medium text-ink transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
              >
                Start a project
                <ArrowUpRight size={17} />
              </Link>

              <p className="mt-3 text-center text-xs text-bone-2">
                No pressure. Just a conversation.
              </p>
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}

function ServiceRow({ service }: { service: (typeof services)[number] }) {
  const Icon = service.icon;

  return (
    <article className="group border-b border-bone/10 py-9 sm:py-10 lg:py-10">
      <div className="grid gap-7 lg:grid-cols-[150px_1.15fr_1fr_230px] lg:items-center lg:gap-8">
        {/* ICON + NUMBER */}
        <div className="flex items-center gap-5 lg:block">
          <div className="grid size-16 shrink-0 place-items-center rounded-xl border border-bone/10 bg-ink-2 text-cobalt transition duration-200 group-hover:border-cobalt/40 group-hover:bg-cobalt/5">
            <Icon size={28} strokeWidth={1.6} />
          </div>

          <div className="flex items-center gap-4 lg:mt-5">
            <span className="font-mono text-sm text-bone-2">{service.number}</span>

            <span className="hidden h-px w-7 bg-bone/20 lg:block" />
          </div>
        </div>

        {/* TITLE + DESCRIPTION */}
        <div>
          <h2 className="max-w-md text-2xl font-semibold tracking-tight sm:text-3xl">
            <Link to="/services/$slug" params={{ slug: service.slug }} className="transition hover:text-cobalt">
              {service.title}
            </Link>
          </h2>

          <p className="mt-3 max-w-md text-sm leading-relaxed text-bone-2 sm:text-base">
            {service.description}
          </p>
        </div>

        {/* FEATURES */}
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {service.features.map((feature) => (
            <li key={feature} className="flex items-center gap-3 text-sm text-bone-2">
              <span className="grid size-4 shrink-0 place-items-center rounded-full border border-cobalt text-cobalt">
                <Check size={10} strokeWidth={2.5} />
              </span>

              <span>{feature}</span>
            </li>
          ))}
        </ul>

        {/* CTA */}
        <div className="lg:justify-self-end">
          <Link
            to="/contact"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-accent bg-cobalt px-5 text-sm font-medium text-ink transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt lg:w-auto"
          >
            Build your project
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}

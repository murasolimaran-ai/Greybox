import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Blocks,
  Check,
  LayoutDashboard,
  Monitor,
  PanelsTopLeft,
  PenTool,
  ReceiptText,
  RefreshCw,
  ShoppingCart,
} from "lucide-react";

import {
  Eyebrow,
  IconBox,
  PageHero,
  primaryButton,
  PrimaryLink,
  secondaryButton,
} from "@/components/site-content";
import { SiteLayout } from "@/components/site-layout";
import { breadcrumbSchema, seoHead } from "@/lib/seo";

const services = [
  {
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
    icon: LayoutDashboard,
  },
  {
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
    slug: "ecommerce-website-development",
    title: "E-Commerce Websites",
    description:
      "Online stores with clear product browsing, simple ordering flows, and fast mobile performance.",
    features: [
      "Product catalogue",
      "Cart & ordering flow",
      "Payment integrations",
      "Mobile-first speed",
    ],
    icon: ShoppingCart,
  },
  {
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
    icon: ReceiptText,
  },
  {
    slug: "web-application-development",
    title: "Custom Digital Experiences",
    description: "Unique digital experiences built when an off-the-shelf solution isn't enough.",
    features: [
      "Custom interactions",
      "Motion & animation",
      "Third-party integrations",
      "Tailored development",
    ],
    icon: Blocks,
  },
] as const;

export const Route = createFileRoute("/services")({
  head: () =>
    seoHead({
      title: "Web Design & Development Services in Chennai | Greybox",
      description:
        "Greybox offers business website development, e-commerce, custom software (ERP, CRM, POS), web applications, website redesign and landing page development for businesses in Chennai and beyond.",
      path: "/services",
      jsonLd: [
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Services", path: "/services" },
        ]),
      ],
    }),
  component: ServicesPage,
});

function ServicesPage() {
  return (
    <SiteLayout>
      <PageHero
        eyebrow="Services"
        title="Digital work built around your business."
        copy="We design and build focused digital experiences, from concept to launch."
      />

      <section className="page grid gap-5 py-16 sm:py-20 md:grid-cols-2 lg:gap-6 lg:py-24">
        {services.map((service) => (
          <article
            key={service.title}
            data-card="service"
            className="glass-panel flex flex-col p-6 sm:p-8"
          >
            <IconBox icon={service.icon} />
            <h2 className="mt-5 text-2xl font-semibold leading-snug tracking-tight">
              <Link
                to="/services/$slug"
                params={{ slug: service.slug }}
                className="focus-ring rounded transition-colors hover:text-cobalt"
              >
                {service.title}
              </Link>
            </h2>
            <p className="mt-2 leading-relaxed text-bone-2">{service.description}</p>
            <ul className="mb-7 mt-5 grid gap-x-6 gap-y-3 xl:grid-cols-2">
              {service.features.map((feature) => (
                <li key={feature} className="flex items-start gap-3 text-[15px] leading-6">
                  <Check
                    size={18}
                    strokeWidth={1.75}
                    aria-hidden
                    className="mt-[3px] shrink-0 text-cobalt"
                  />
                  {feature}
                </li>
              ))}
            </ul>
            <div className="mt-auto flex flex-wrap gap-3 border-t border-border pt-6">
              <Link to="/contact" className={primaryButton}>
                Build your project
              </Link>
              <Link
                to="/services/$slug"
                params={{ slug: service.slug }}
                aria-label={`Learn more about ${service.title}`}
                className={secondaryButton}
              >
                Learn more
              </Link>
            </div>
          </article>
        ))}
      </section>

      <section className="border-t border-border bg-section">
        <div className="page py-16 sm:py-20 lg:py-24">
          <div className="glass-panel flex flex-wrap items-center justify-between gap-x-12 gap-y-8 p-6 sm:p-10">
            <div className="max-w-xl">
              <Eyebrow>Let's build together</Eyebrow>
              <h2 className="mt-3 text-[32px] font-semibold leading-[1.15] tracking-tight sm:text-[40px]">
                Have a project in mind?
              </h2>
              <p className="mt-4 text-[17px] leading-relaxed text-bone-2">
                Tell us about your idea and we'll help you turn it into a focused, high-quality
                digital experience.
              </p>
            </div>
            <div>
              <PrimaryLink to="/contact">Start a project</PrimaryLink>
              <p className="mt-3 text-sm text-bone-2">No pressure. Just a conversation.</p>
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}

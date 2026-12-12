import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Github,
  Linkedin,
  Mail,
  MessageCircle,
  Code2,
  Database,
  MoreHorizontal,
  Phone,
  PenTool,
  Server,
  Wrench,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { SiteLayout } from "@/components/site-layout";
import murasolimaranPhoto from "@/assets/about_photo/murasolimaran.webp";
import rokithPhoto from "@/assets/about_photo/rokith.webp";
import heroImage from "@/assets/portfolio-hero.webp";
import { CONTACT } from "@/lib/contact";
import { projects, type Project } from "@/lib/projects";
import { seoHead } from "@/lib/seo";

const WHATSAPP_URL = CONTACT.whatsappUrl;

const services = [
  [
    "01",
    "Business Websites",
    "Professional websites designed to communicate your business clearly, build trust, and turn visitors into enquiries.",
    "/services/business-website-development",
  ],
  [
    "02",
    "E-Commerce Websites",
    "Online stores with clear product browsing, simple ordering and payments, built for retail, food and service brands.",
    "/services/ecommerce-website-development",
  ],
  [
    "03",
    "Landing Pages",
    "Focused pages built around one offer, campaign or service, with a single clear next step.",
    "/services/landing-page-development",
  ],
  [
    "04",
    "Website Redesigns",
    "Modernise an existing website with better structure, responsive design, usability, performance and visual consistency.",
    "/services/website-redesign",
  ],
  [
    "05",
    "Web Applications",
    "Custom web interfaces, dashboards, booking flows and customer-facing applications built around your requirements.",
    "/services/web-application-development",
  ],
  [
    "06",
    "Custom Software (ERP, CRM, POS)",
    "Tailor-made business systems such as ERP, CRM and POS, plus integrations and any custom solution your operations need.",
    "/services/custom-software-development",
  ],
] as const;

const processSteps = [
  [
    "01",
    "DISCOVER — Requirements & Goals",
    "Understanding the problem, the users, and what success actually looks like before any design or code begins.",
  ],
  [
    "02",
    "PLAN — Strategy & Structure",
    "Mapping the technical architecture, database schema, and product roadmap — turning requirements into a concrete build plan.",
  ],
  [
    "03",
    "DESIGN — UI/UX & Experience",
    "Designing interfaces that are premium and functional — wireframes, prototypes, and a component system that scales with the product.",
  ],
  [
    "04",
    "BUILD — Development & Integration",
    "Full-stack development — frontend, backend, database, and API — built and integrated as one working product, not separate pieces stitched together later.",
  ],
  [
    "05",
    "REFINE — Testing & Optimization",
    "Cross-browser and cross-device testing, performance tuning, accessibility checks, and bug fixes before anything reaches production.",
  ],
  [
    "06",
    "LAUNCH — Deployment & Handover",
    "Production deployment, monitoring and error tracking setup, and clean documentation — so the product keeps running reliably after handover.",
  ],
] as const;
const team = [
  {
    number: "01",
    name: "Rokith M",
    role: "CO-FOUNDER · WEB DEVELOPER",
    bio: "Focuses on building high-quality, scalable web applications and clean user experiences.",
    photo: rokithPhoto,
    github: "https://github.com/rokith1125-hub",
    linkedin: "https://www.linkedin.com/in/rokith-m",
  },
  {
    number: "02",
    name: "Murasolimaran E",
    role: "CO-FOUNDER · UI/UX & FRONTEND",
    bio: "Designs and develops modern, user-focused websites and interfaces.",
    photo: murasolimaranPhoto,
    github: "https://github.com/murasolimaran-ai",
    linkedin: "https://www.linkedin.com/in/murasoli-maran/",
  },
] as const;
const faqs = [
  [
    "What does a typical project involve?",
    "We start by understanding your business, goals, audience, content, and requirements. From there, we plan the structure, design the experience, build the website, test it across devices, and handle the final deployment.",
  ],
  [
    "How much does a website cost?",
    "Project pricing depends on the number of pages, design requirements, functionality, integrations, and technical complexity. After understanding the scope, we provide a clear project quote before development begins.",
  ],
  [
    "How long does a website take to build?",
    "The timeline depends on the project's scope and how quickly content, feedback, and approvals are provided. A focused website can move relatively quickly, while larger websites and custom applications require more planning and development time.",
  ],
  [
    "Do you work with existing websites?",
    "Yes. We can redesign or improve an existing website, including its structure, UI, responsiveness, performance, accessibility, and overall user experience.",
  ],
  [
    "Do you build responsive websites?",
    "Yes. Websites are designed and tested for desktop, tablet, and mobile screen sizes so the experience remains usable and consistent across devices.",
  ],
  [
    "Can you build custom functionality?",
    "Yes. Depending on the requirement, we can build custom forms, dashboards, authentication, APIs, database-backed functionality, integrations, and other web application features.",
  ],
  [
    "Do you handle backend development?",
    "Yes. When a project requires it, we can handle the backend, API integration, database design, authentication, and related infrastructure alongside the frontend.",
  ],
  [
    "Do you handle deployment?",
    "Yes. Deployment, production configuration, domain setup, and the final handover can be included as part of the project.",
  ],
  [
    "Can I provide my own design?",
    "Yes. If you already have a Figma design, brand system, wireframes, or another approved design, we can work from it and handle the development and deployment.",
  ],
  [
    "How do we get started?",
    "Send us a few details about your business, what you want to build, and what you need help with. We will review the requirements and discuss the appropriate next steps.",
  ],
] as const;

export const Route = createFileRoute("/")({
  head: () => {
    const head = seoHead({
      title: "GreyBox Technologies | Web Development & Software Solutions",
      description: "GreyBox Technologies builds modern websites, web applications, e-commerce platforms and custom software solutions for businesses. Explore our services, projects and technology expertise.",
      path: "/",
    });
    return {
      ...head,
      links: [
        ...head.links,
        { rel: "preload", as: "image", href: heroImage, fetchPriority: "high" as const },
      ],
    };
  },
  component: Portfolio,
});

function Portfolio() {
  const [showAll, setShowAll] = useState(false);
  const [activeFaq, setActiveFaq] = useState<string | null>(null);
  const visibleProjects = showAll ? projects : projects.slice(0, 3);

  return (
    <SiteLayout>
      <WelcomeModal />
<section
  id="home"
  className="relative min-h-[520px] overflow-hidden bg-cover bg-no-repeat bg-[position:78%_center] sm:min-h-[580px] sm:bg-[position:70%_center] md:min-h-[620px] md:bg-[position:62%_center] lg:bg-[position:60%_center] xl:bg-center"
  style={{ backgroundImage: `url(${heroImage})` }}
>
  {/* Desktop / tablet: smooth dark-to-light image transition */}
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 z-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.92)_0%,rgba(0,0,0,0.84)_18%,rgba(0,0,0,0.70)_35%,rgba(0,0,0,0.52)_50%,rgba(0,0,0,0.30)_62%,rgba(0,0,0,0.12)_70%,transparent_75%)]"
  />

  {/* Mobile: darker upper area for text readability */}
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 z-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.82)_0%,rgba(0,0,0,0.68)_38%,rgba(0,0,0,0.38)_65%,rgba(0,0,0,0.08)_100%)] sm:hidden"
  />

  <div className="relative z-10 mx-auto flex max-w-[1200px] items-start px-4 pt-8 pb-8 text-left sm:px-6 sm:pt-12 sm:pb-10 lg:px-8 lg:pt-16 lg:pb-4">
    <div className="max-w-[680px]">
      <h1
        className="anim-rise max-w-[14ch] text-balance text-[clamp(2.4rem,9.5vw,4rem)] font-semibold leading-[0.98] tracking-tight sm:max-w-[16ch] sm:text-[clamp(2.8rem,5vw,5.5rem)] sm:leading-[0.98]"
        style={{ animationDelay: "80ms" }}
      >
        We Build Digital Experiences That{" "}
        <span className="text-cobalt">Grow Businesses.</span>
      </h1>

      <p
        className="anim-rise mt-5 max-w-[560px] text-[15px] leading-[1.65] text-bone-2 sm:mt-8 sm:text-lg sm:leading-relaxed"
        style={{ animationDelay: "160ms" }}
      >
        From business websites and e-commerce platforms to custom web
        applications, we help businesses across Tamil Nadu and Bengaluru
        build their digital presence.
      </p>

      <div
        className="anim-rise mt-7 flex flex-wrap gap-3 sm:mt-10 sm:gap-4"
        style={{ animationDelay: "240ms" }}
      >
        {/* Primary CTA */}
        <Link
          to="/contact"
          className="inline-flex h-12 items-center gap-2 rounded-xl bg-cobalt px-5 font-medium text-ink transition-all duration-200 hover:bg-white hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black sm:px-6"
        >
          Start a Project <ArrowUpRight size={16} />
        </Link>

        {/* Secondary CTA */}
        <Link
          to="/work"
          className="inline-flex h-12 items-center gap-2 rounded-xl border border-bone/15 px-5 text-bone transition hover:border-cobalt/60 hover:text-cobalt sm:px-6"
        >
          Explore Our Work <span className="font-mono text-sm">→</span>
        </Link>
      </div>
      
    </div>
  </div>
</section>

<section id="services" className="scroll-mt-16 border-t border-bone/10">
        <div className="mx-auto max-w-[1200px] px-4 py-24 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="SERVICES" title="What we build." />
          <p className="mx-auto mt-6 max-w-2xl text-center leading-relaxed text-bone-2">
            From business websites and online stores to custom software for your daily operations,
            we build around what your business actually needs.
          </p>
          <div className="mt-12 grid items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">
            {services.map(([number, title, text, href]) => (
              <NumberedCard key={number} number={number} title={title} text={text} href={href} />
            ))}
          </div>
          <div className="mt-10 flex justify-center">
            <Link
              to="/services"
              className="inline-flex h-12 items-center gap-2 rounded-xl border border-bone/15 px-6 text-sm transition hover:border-cobalt/60 hover:text-cobalt"
            >
              View all services <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </section>
<section
  id="about"
  className="scroll-mt-16 border-y border-bone/10 bg-black"
>
  <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
    {/* ABOUT + TEAM */}
    <div className="grid gap-12 lg:grid-cols-[0.78fr_1.22fr] lg:items-stretch lg:gap-10 xl:gap-12">
      
      {/* LEFT — ABOUT CONTENT */}
      <div className="flex min-w-0 flex-col justify-center lg:pr-6">
        <div className="mb-5 text-[10px] font-medium uppercase tracking-[0.38em] text-cobalt">
          ABOUT
        </div>

        <h2 className="max-w-[470px] text-[42px] font-semibold leading-[0.97] tracking-[-0.05em] text-bone sm:text-[52px] lg:text-[56px]">
          Small team.
          <br />
          Direct
          <br />
          communication.
          <br />
          Serious about
          <br />
          the details.
        </h2>

        <p className="mt-7 max-w-[430px] text-[13px] leading-[1.75] text-bone-2 sm:text-[14px]">
          Greybox is an independent web development studio building
          thoughtful, high-quality websites and digital experiences for
          businesses and growing teams.
        </p>

        <a
          href="/contact"
          className="mt-8 inline-flex min-h-10 w-fit items-center gap-2 rounded-xl border border-bone/20 px-4 py-2.5 text-[11px] font-medium text-bone transition-colors duration-200 hover:border-cobalt hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
        >
          <span>Work with Greybox</span>
          <ArrowUpRight size={14} strokeWidth={1.8} />
        </a>
      </div>

      {/* RIGHT — SPLIT PORTRAITS */}
      <div className="relative min-w-0">
        <div className="grid min-h-[520px] grid-cols-2 overflow-hidden sm:min-h-[580px] lg:min-h-[620px]">
          
{team.map((member, index) => (
  <article
    key={member.name}
    className={[
      "group relative min-w-0 overflow-hidden rounded-tl-[50px] rounded-br-[50px] border border-white/80 bg-ink-3",
    ].join(" ")}
  >
    {/* IMAGE */}
              <div className="absolute inset-0">
                <img
                  src={member.photo}
                  alt={`${member.name} — Greybox`}
                  width="720"
                  height="1080"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-[50%_20%] transition-transform duration-700 ease-out group-hover:scale-[1.025] md:object-center"
                />
              </div>
              {/* TOP CINEMATIC DARKENING */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-[28%] bg-gradient-to-b from-black/30 via-black/5 to-transparent"
              />

              {/* BOTTOM SMOOTH FADE */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-black via-black/80 to-transparent"
              />

              {/* VERY SUBTLE SIDE DEPTH */}
              <div
                aria-hidden="true"
                className={[
                  "absolute inset-y-0 w-[28%] pointer-events-none",
                  index === 0
                    ? "left-0 bg-gradient-to-r from-black/25 to-transparent"
                    : "right-0 bg-gradient-to-l from-black/25 to-transparent",
                ].join(" ")}
              />

              {/* NUMBER */}
              <div className="absolute left-4 top-4 z-10 text-[9px] font-medium uppercase tracking-[0.25em] text-white/80 sm:left-5 sm:top-5">
                {member.number}
              </div>

              {/* MEMBER CONTENT */}
              <div className="absolute inset-x-0 bottom-0 z-10 px-3.5 pb-4 sm:px-5 sm:pb-6 lg:px-6 lg:pb-7">
                <h3 className="text-[16px] font-semibold leading-tight tracking-[-0.025em] text-bone sm:text-[20px]">
                  {member.name}
                </h3>

                <p className="mt-1.5 text-[7px] font-medium uppercase tracking-[0.16em] text-bone/65 sm:mt-2 sm:text-[9px]">
                  {member.role}
                </p>

                <p className="mt-2 max-w-[260px] text-[10px] leading-[1.5] text-bone/65 sm:mt-3 sm:text-[12px]">
                  {member.bio}
                </p>

                {/* SOCIAL LINKS */}
                <div className="mt-4 flex items-center gap-3">
                  {member.linkedin && (
                    <a
                      href={member.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${member.name} on LinkedIn`}
                      className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-full border border-white/15 text-bone transition-colors duration-200 hover:border-cobalt hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/60"
                    >
                      <Linkedin size={14} strokeWidth={1.8} />
                    </a>
                  )}

                  {member.github && (
                    <a
                      href={member.github}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${member.name} on GitHub`}
                      className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-full border border-white/15 text-bone transition-colors duration-200 hover:border-cobalt hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/60"
                    >
                      <Github size={14} strokeWidth={1.8} />
                    </a>
                  )}
                </div>
              </div>

              {/* CENTER ACCENT */}
              {index === 0 && (
                <div
                  aria-hidden="true"
                  className="absolute -right-px top-[8%] z-20 h-[68%] w-px bg-gradient-to-b from-transparent via-cobalt to-transparent opacity-80"
                />
              )}
            </article>
          ))}
        </div>
      </div>
    </div>

    {/* SHARED STANDARD */}
    <div className="mt-12 border-t border-bone/10 pt-7 sm:mt-16 sm:pt-8 lg:mt-20">
      <div className="flex items-start gap-4 sm:gap-5">
        
        {/* BLUE DOT */}
        <div
          aria-hidden="true"
          className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border border-cobalt/50 sm:size-9"
        >
          <span className="size-1.5 rounded-full bg-cobalt" />
        </div>

        <div className="min-w-0">
          <p className="text-[12px] font-medium text-bone sm:text-[13px]">
            Two people. One shared standard.
          </p>

          <p className="mt-1.5 max-w-[650px] text-[11px] leading-[1.65] text-bone-2 sm:text-[12px]">
            Different strengths, same goal — creating simple, effective,
            and meaningful digital experiences.
          </p>
        </div>
      </div>
    </div>
  </div>
</section>

      <section id="work" className="mx-auto max-w-[1200px] scroll-mt-16 px-4 py-24 sm:px-6 lg:px-8">
        <SectionHeading eyebrow="WORK" title="Selected work." />
        <div className="mt-12 grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visibleProjects.map((project, index) => (
            <ProjectCard key={project.slug} project={project} delay={index * 60} />
          ))}
        </div>
        <div className="mt-10 flex justify-center">
          <Link
            to="/work"
            className="inline-flex h-12 items-center gap-2 rounded-xl border border-bone/15 px-6 text-sm transition hover:border-cobalt/60 hover:text-cobalt"
          >
            View {Math.max(projects.length - visibleProjects.length, 0)} more projects{" "}
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </section>
      <section id="skills" className="scroll-mt-16 border-t border-bone/10">
        <div className="mx-auto max-w-[1200px] px-4 py-24 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="STACK" title="A focused product engineering toolkit." />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { title: "Frontend", icon: Code2, items: ["React", "TypeScript", "Next.js", "Tailwind"] },
              {
                title: "Backend",
                icon: Server,
                items: ["Node.js", "Express / Fastify", "REST & GraphQL APIs", "Authentication"],
              },
              { title: "Database & Infra", icon: Database, items: ["PostgreSQL", "Supabase", "MongoDB", "Docker"] },
              { title: "Tools", icon: Wrench, items: ["Vite", "Figma", "Git", "Storybook"] },
              { title: "Design", icon: PenTool, items: ["Systems", "Typography", "Motion", "Accessibility"] },
              { title: "Other", icon: MoreHorizontal, items: ["CSS", "Testing", "Code review", "Performance"] },
            ].map((group) => {
              const Icon = group.icon;

              return (
              <article key={group.title} className="group rounded-xl border border-white/10 bg-ink-2 p-6 transition duration-200 hover:-translate-y-0.5 hover:border-cobalt/35 hover:bg-ink-3">
                <div className="flex items-center gap-3">
                  <Icon size={23} strokeWidth={1.7} className="text-cobalt transition-colors group-hover:text-cobalt/90" />
                  <h3 className="text-lg font-semibold text-bone">{group.title}</h3>
                </div>
                <ul className="mt-5 space-y-2.5 text-sm leading-relaxed text-bone-2">
                  {group.items.map((item) => (
                    <li key={item} className="flex items-center gap-3">
                      <span className="size-1.5 shrink-0 rounded-full bg-cobalt" />
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
              );
            })}
          </div>
        </div>
      </section>
      <section id="process" className="scroll-mt-16 border-t border-bone/10">
        <div className="mx-auto max-w-[1200px] px-4 py-24 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="PROCESS" title="A clear path from requirements to launch." />
          <div className="mt-12 grid items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">
            {processSteps.map(([number, title, text]) => (
              <NumberedCard key={number} number={number} title={title} text={text} />
            ))}
          </div>
        </div>
      </section>

      <section id="why" className="border-t border-bone/10">
        <div className="mx-auto max-w-[1200px] px-4 py-24 sm:px-6">
          <SectionHeading eyebrow="WHY GREYBOX" title="Thoughtful work. Clear communication." />
          <div className="mx-auto mt-10 grid max-w-5xl gap-8 text-center md:grid-cols-2">
            <ValuePoint
              title="Direct collaboration"
              text="You work directly with the person designing and building your project, keeping communication simple and decisions clear."
            />
            <ValuePoint
              title="Built around your business"
              text="Every project starts with understanding your goals, audience, content, and requirements instead of forcing your business into a generic template."
            />
            <ValuePoint
              title="One clear process"
              text="Requirements, planning, design, development, testing, and deployment follow one structured process from beginning to launch."
            />
            <ValuePoint
              title="Built to last"
              text="Responsive layouts, accessibility, performance, maintainability, and clean implementation are considered throughout the build."
            />
          </div>
        </div>
      </section>

      <section aria-label="Client notes" className="border-t border-bone/10 bg-ink">
        <div className="mx-auto max-w-[1200px] px-4 py-24 sm:px-6">
          <SectionHeading eyebrow="CLIENT NOTES" title="Building the first partnerships." />
          <div className="glass-panel mx-auto mt-10 max-w-3xl rounded-xl p-6 text-center">
            <p className="leading-relaxed text-bone-2">
              Greybox is currently building its client portfolio.
            </p>
            <p className="mt-4 leading-relaxed text-bone-2">
              Rather than filling this space with made-up testimonials, we are keeping it open for
              the real voices of the businesses we work with next.
            </p>
            <p className="mt-4 leading-relaxed text-bone-2">
              If you have a project in mind, we would love to build something worth talking about.
            </p>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
              className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-cobalt px-6 font-medium text-ink transition hover:bg-bone"
            >
              Start a project <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
      </section>

      <section id="social" className="hidden scroll-mt-16 border-t border-bone/10">
        <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-8 px-4 py-24 text-center sm:px-6 md:flex-row md:items-center md:text-left">
          <SectionHeading eyebrow="FIND US" title="See the code, not just the screenshots." />
          <div className="flex flex-wrap justify-center gap-3 md:justify-end">
            <SocialLink
              href="https://github.com"
              label="GitHub — see our code"
              icon={<Github size={16} />}
            />
            <SocialLink
              href="https://linkedin.com"
              label="LinkedIn — follow Greybox"
              icon={<Linkedin size={16} />}
            />
          </div>
        </div>
      </section>

      <section
        id="contact"
        className="contact-atmosphere relative scroll-mt-16 overflow-hidden border-t border-bone/10"
      >
        <div className="relative mx-auto max-w-[1200px] px-4 py-24 sm:px-6 sm:py-28 lg:px-8 lg:py-32">
          <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-20">
            <div className="text-left">
              <div className="inline-flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.28em] text-cobalt">
                <span className="h-px w-8 bg-cobalt" />
                CONTACT
              </div>
              <h2 className="mt-6 max-w-3xl text-balance text-5xl font-semibold leading-[0.98] tracking-tight sm:text-6xl lg:text-7xl">
                Let’s build something <span className="text-cobalt">great.</span>
              </h2>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-bone-2 sm:text-lg">
                Have a project in mind? Tell us what you’re looking to build, and let’s
                start the conversation.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex h-12 items-center gap-2 rounded-xl bg-cobalt px-6 font-medium text-ink shadow-lg shadow-cobalt/10 transition hover:-translate-y-0.5 hover:bg-bone"
                >
                  Start a project{" "}
                  <ArrowUpRight
                    size={16}
                    className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </a>
                <a
                  href={`mailto:${CONTACT.email}`}
                  className="inline-flex h-12 items-center gap-2 rounded-xl border border-bone/15 bg-white/[0.02] px-6 transition hover:border-cobalt/60 hover:bg-cobalt/5 hover:text-cobalt"
                >
                  Email Greybox <Mail size={16} />
                </a>
              </div>
            </div>
            <div className="relative rounded-xl border border-border-strong bg-ink-3/70 p-5 shadow-2xl backdrop-blur-xl sm:p-6">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-cobalt">
                    READY TO TALK?
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold tracking-tight">Start a project</h3>
                </div>
                <div className="grid size-12 place-items-center rounded-xl border border-cobalt/30 bg-cobalt/10 text-cobalt shadow-inner shadow-cobalt/10">
                  <ArrowUpRight size={20} />
                </div>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-bone-2">
                Share a few details about your project and we’ll help you figure out the right
                direction.
              </p>
              <div className="mt-6 space-y-3">
                <div className="flex items-center gap-3 rounded-xl border border-bone/10 bg-ink/40 p-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-cobalt/20 bg-cobalt/10 text-cobalt">
                    <Mail size={17} />
                  </span>
                  <span className="text-sm text-bone-2">Tell us about your idea</span>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-bone/10 bg-ink/40 p-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-cobalt/20 bg-cobalt/10 text-cobalt">
                    <ArrowUpRight size={17} />
                  </span>
                  <span className="text-sm text-bone-2">Share your goals</span>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-bone/10 bg-ink/40 p-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-cobalt/20 bg-cobalt/10 text-cobalt">
                    <Phone size={17} />
                  </span>
                  <span className="text-sm text-bone-2">Get a tailored solution</span>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-14 grid gap-3 border-t border-bone/10 pt-6 sm:grid-cols-2 lg:grid-cols-3">
            <ContactDetail
              href={`tel:${CONTACT.rokith.phoneNumber}`}
              icon={
                <span className="grid size-10 place-items-center rounded-xl border border-cobalt/20 bg-cobalt/10 text-cobalt">
                  <Phone size={17} />
                </span>
              }
              label={CONTACT.rokith.name}
              value={CONTACT.rokith.displayNumber}
            />
            <ContactDetail
              href={`tel:${CONTACT.murasolimaran.phoneNumber}`}
              icon={
                <span className="grid size-10 place-items-center rounded-xl border border-cobalt/20 bg-cobalt/10 text-cobalt">
                  <Phone size={17} />
                </span>
              }
              label={CONTACT.murasolimaran.name}
              value={CONTACT.murasolimaran.displayNumber}
            />
            <ContactDetail
              href={`mailto:${CONTACT.email}`}
              icon={
                <span className="grid size-10 place-items-center rounded-xl border border-cobalt/20 bg-cobalt/10 text-cobalt">
                  <Mail size={17} />
                </span>
              }
              label="Email"
              value={CONTACT.email}
            />
          </div>
        </div>
      </section>
      <section id="faq" className="scroll-mt-16 border-t border-bone/10">
        <div className="mx-auto grid max-w-[1200px] gap-14 px-4 py-24 sm:px-6 sm:py-28 lg:grid-cols-12 lg:gap-20 lg:px-8">
          <div className="lg:col-span-4 lg:pt-2">
            <SectionHeading eyebrow="FAQ" title="Common questions." />
          </div>
          <div className="lg:col-span-8">
            {faqs.map(([question, answer], index) => (
              <FaqItem
                key={question}
                id={`faq-${index + 1}`}
                question={question}
                answer={answer}
                active={activeFaq === `faq-${index + 1}`}
                onToggle={() =>
                  setActiveFaq((current) =>
                    current === `faq-${index + 1}` ? null : `faq-${index + 1}`,
                  )
                }
              />
            ))}
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}

function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mx-auto text-center">
      <div className="font-mono text-[11px] uppercase tracking-[0.28em] text-cobalt">{eyebrow}</div>
      <h2 className="mx-auto mt-3 max-w-[24ch] text-4xl font-semibold leading-tight tracking-tight lg:text-5xl">
        {title}
      </h2>
    </div>
  );
}
function InfoPanel({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`glass-panel rounded-xl p-6 text-center ${className}`}>
      <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-bone-2">{label}</div>
      <div className="mt-3 text-lg">{children}</div>
    </div>
  );
}
function NumberedCard({
  number,
  title,
  text,
  href,
}: {
  number: string;
  title: string;
  text: string;
  href?: string;
}) {
  const body = (
    <>
      <span className="font-mono text-3xl text-cobalt">{number}</span>
      <h3 className="mt-6 text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-bone-2">{text}</p>
      {href && (
        <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-medium text-cobalt">
          Learn more <ArrowUpRight size={14} aria-hidden="true" />
        </span>
      )}
    </>
  );
  const cls =
    "glass-panel flex min-h-52 flex-col rounded-xl p-6 transition hover:-translate-y-1 hover:border-cobalt/40";
  return href ? (
    <Link
      to={href}
      aria-label={`${title} — learn more`}
      className={`${cls} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt`}
    >
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
function ValuePoint({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex gap-3 text-left leading-relaxed text-bone-2">
      <Check size={17} className="mt-1 shrink-0 text-cobalt" />
      <p>
        <span className="font-medium text-bone">{title}</span>
        <br />
        {text}
      </p>
    </div>
  );
}
function SocialLink({ href, label, icon }: { href: string; label: string; icon: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex h-12 items-center gap-2 rounded-xl border border-bone/15 px-5 text-sm transition hover:border-cobalt/60 hover:text-cobalt"
    >
      {icon}
      {label}
    </a>
  );
}
function SocialIcon({ href, label, icon }: { href: string; label: string; icon: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="grid size-10 place-items-center rounded-xl border border-bone/15 transition hover:border-cobalt/60 hover:text-cobalt"
    >
      {icon}
    </a>
  );
}
function ContactDetail({
  href,
  icon,
  label,
  value,
}: {
  href: string;
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <a
      href={href}
      className="glass-panel flex min-w-0 items-start gap-3 rounded-xl p-5 transition hover:border-cobalt/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
    >
      <span className="mt-0.5 shrink-0 text-cobalt">{icon}</span>
      <span className="min-w-0">
        <span className="block font-medium text-bone">{label}</span>
        <span className="mt-1 block break-words text-sm text-bone-2">{value}</span>
      </span>
    </a>
  );
}
function WelcomeModal() {
  const [visible, setVisible] = useState(true);
  const [closing, setClosing] = useState(false);

  const close = () => {
    if (!closing) setClosing(true);
  };

  useEffect(() => {
    const timer = window.setTimeout(close, 1500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!visible || !closing) return;
    const timer = window.setTimeout(() => setVisible(false), 225);
    return () => window.clearTimeout(timer);
  }, [closing, visible]);

  useEffect(() => {
    if (!visible) return;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [visible]);

  if (!visible) return null;
  return (
    <div className="fixed inset-0 z-[600] grid place-items-center p-4">
      <button
        type="button"
        aria-label="Close welcome message"
        onClick={close}
        className="absolute inset-0 cursor-default"
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-heading"
        className={`relative w-full max-w-[440px] rounded-xl border border-bone/15 bg-ink-3 p-6 transition-[opacity,transform] duration-300 motion-reduce:duration-0 ${
          closing ? "translate-y-1.5 scale-[0.98] opacity-0" : "translate-y-0 scale-100 opacity-100"
        }`}
      >
        <button
          type="button"
          aria-label="Close welcome message"
          onClick={close}
          className="absolute right-3 top-3 grid size-11 place-items-center rounded-lg border border-bone/10 text-bone-2 transition hover:border-cobalt/60 hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
        >
          <X size={17} />
        </button>

        <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-bone">
          Welcome to Greybox
        </div>

        <h2
          id="welcome-heading"
          className="mt-4 max-w-[13ch] text-2xl font-semibold leading-tight tracking-tight sm:text-3xl"
        >
          What does your business need?
        </h2>

        <p className="mt-4 max-w-[38ch] text-sm leading-relaxed text-bone-2">
          Tell us what you&apos;re trying to solve.
          <br />
          We&apos;ll help turn the problem into the right digital solution.
        </p>
      </section>
    </div>
  );
}
function FaqItem({
  id,
  question,
  answer,
  active,
  onToggle,
}: {
  id: string;
  question: string;
  answer: string;
  active: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="py-6">
      <button
        id={`${id}-trigger`}
        type="button"
        aria-expanded={active}
        aria-controls={`${id}-content`}
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center justify-between gap-6 text-left text-lg"
      >
        <span>{question}</span>
        <ChevronDown
          size={18}
          className={`shrink-0 text-bone-2 transition-transform duration-200 ${active ? "rotate-180" : ""}`}
        />
      </button>
      <div
        id={`${id}-content`}
        role="region"
        aria-labelledby={`${id}-trigger`}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${active ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
      >
        <div className="overflow-hidden">
          <p className="mt-4 max-w-[60ch] leading-relaxed text-bone-2">{answer}</p>
        </div>
      </div>
    </div>
  );
}
function ProjectCard({ project, delay }: { project: Project; delay: number }) {
  const [paused, setPaused] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const images = project.image;

  useEffect(() => {
    setActiveImage(0);
  }, [images.length]);

  useEffect(() => {
    if (paused || images.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveImage((current) => (current + 1) % images.length);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [images.length, paused]);

  return (
    <a
      href={project.href}
      target="_blank"
      rel="noreferrer"
      className="group glass-panel anim-rise flex h-full flex-col rounded-xl p-4 transition hover:border-cobalt/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
      style={{ animationDelay: `${delay}ms` }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative aspect-video overflow-hidden rounded-xl bg-ink-2">
        {images.map((image, index) => (
          <img
            key={`${project.slug}-${image}`}
            src={image}
            alt={`${project.name} interface view ${index + 1}`}
            width={1024}
            height={768}
            loading="lazy"
            decoding="async"
            className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-200 ${index === activeImage ? "opacity-100" : "opacity-0"}`}
          />
        ))}
        <span className="absolute left-3 top-3 font-mono text-[10px] text-bone-2/80">
          {project.number} / {String(projects.length).padStart(2, "0")}
        </span>
        {images.length > 1 && (
          <div
            className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5"
            aria-label={`Image ${activeImage + 1} of ${images.length}`}
          >
            {images.map((image, index) => (
              <span
                key={image}
                aria-hidden="true"
                className={`size-1.5 rounded-full border border-bone transition ${index === activeImage ? "bg-bone" : "bg-transparent"}`}
              />
            ))}
          </div>
        )}
      </div>
      <div className="flex items-start justify-between pt-5">
        <div>
          <h3 className="text-lg font-semibold">{project.name}</h3>
          <p className="mt-1 text-sm text-bone-2">{project.description}</p>
        </div>
        <ArrowUpRight size={55} className="text-bone-2 transition group-hover:text-cobalt" />
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {project.features.map((feature) => (
          <span
            key={feature}
            className="rounded-xl border border-bone/10 px-2 py-1 font-mono text-[11px]"
          >
            {feature}
          </span>
        ))}
      </div>
    </a>
  );
}

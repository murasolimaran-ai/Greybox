import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ChevronDown,
  Code2,
  Github,
  Handshake,
  LayoutDashboard,
  Lightbulb,
  Linkedin,
  Mail,
  Map,
  MessageCircle,
  MessagesSquare,
  Monitor,
  PanelsTopLeft,
  PenTool,
  Phone,
  ReceiptText,
  RefreshCw,
  Rocket,
  Route as RouteIcon,
  Search,
  ShieldCheck,
  ShoppingCart,
  Store,
  Target,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import heroImage from "@/assets/portfolio-hero.webp";
import {
  Eyebrow,
  IconBox,
  PrimaryLink,
  ProjectCard,
  SecondaryLink,
  secondaryButton,
  SectionHeading,
  StepPath,
} from "@/components/site-content";
import { CurveTop } from "@/components/curves";
import { SiteLayout } from "@/components/site-layout";
import { ContactCard, EnquiryCard } from "@/enquiry/EnquiryCard";
import { CONTACT } from "@/lib/contact";
import { projects } from "@/lib/projects";
import { seoHead } from "@/lib/seo";
import { team, type Member } from "@/lib/team";

const services = [
  [
    Monitor,
    "Business Websites",
    "Professional websites designed to communicate your business clearly, build trust, and turn visitors into enquiries.",
    "/services/business-website-development",
  ],
  [
    ShoppingCart,
    "E-Commerce Websites",
    "Online stores with clear product browsing, simple ordering and payments, built for retail, food and service brands.",
    "/services/ecommerce-website-development",
  ],
  [
    PanelsTopLeft,
    "Landing Pages",
    "Focused pages built around one offer, campaign or service, with a single clear next step.",
    "/services/landing-page-development",
  ],
  [
    RefreshCw,
    "Website Redesigns",
    "Modernise an existing website with better structure, responsive design, usability, performance and visual consistency.",
    "/services/website-redesign",
  ],
  [
    LayoutDashboard,
    "Web Applications",
    "Custom web interfaces, dashboards, booking flows and customer-facing applications built around your requirements.",
    "/services/web-application-development",
  ],
  [
    ReceiptText,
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
/** Discover, plan, design, build, refine, launch. */
const stepIcons = [Search, Map, PenTool, Code2, ShieldCheck, Rocket];

const reasons = [
  [
    MessagesSquare,
    "Direct collaboration",
    "You work directly with the person designing and building your project, keeping communication simple and decisions clear.",
  ],
  [
    Store,
    "Built around your business",
    "Every project starts with understanding your goals, audience, content, and requirements instead of forcing your business into a generic template.",
  ],
  [
    RouteIcon,
    "One clear process",
    "Requirements, planning, design, development, testing, and deployment follow one structured process from beginning to launch.",
  ],
  [
    ShieldCheck,
    "Built to last",
    "Responsive layouts, accessibility, performance, maintainability, and clean implementation are considered throughout the build.",
  ],
] as const;

const contactSteps = [
  [Lightbulb, "Tell us about your idea"],
  [Target, "Share your goals"],
  [Handshake, "Get a tailored solution"],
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
      description:
        "GreyBox Technologies builds modern websites, web applications, e-commerce platforms and custom software solutions for businesses. Explore our services, projects and technology expertise.",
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
  const [activeFaq, setActiveFaq] = useState<string | null>(null);
  const visibleProjects = projects.slice(0, 3);

  return (
    <SiteLayout>
      <WelcomeModal />

      <section
        id="home"
        className="relative flex min-h-[560px] overflow-hidden bg-cover bg-[position:78%_center] bg-no-repeat sm:min-h-[600px] sm:bg-[position:70%_center] md:min-h-[640px] md:bg-[position:62%_center] lg:bg-[position:60%_center] xl:bg-center"
        style={{ backgroundImage: `url(${heroImage})` }}
      >
        {/* Desktop / tablet: smooth dark-to-light image transition */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.92)_0%,rgba(0,0,0,0.84)_18%,rgba(0,0,0,0.70)_35%,rgba(0,0,0,0.52)_50%,rgba(0,0,0,0.30)_62%,rgba(0,0,0,0.12)_70%,transparent_75%)]"
        />
        {/* Mobile: darker upper area for text readability */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.82)_0%,rgba(0,0,0,0.68)_38%,rgba(0,0,0,0.38)_65%,rgba(0,0,0,0.08)_100%)] sm:hidden"
        />

        <div className="page relative flex items-start pb-12 pt-12 sm:items-center sm:py-16">
          <div className="max-w-[680px]">
            <h1 className="anim-rise max-w-[15ch] text-balance text-[clamp(2.4rem,9.5vw,3.5rem)] font-semibold leading-[1.04] tracking-tight sm:max-w-[16ch] sm:text-[clamp(3.25rem,5vw,4.5rem)]">
              We Build Digital Experiences That{" "}
              <span className="text-cobalt">Grow Businesses.</span>
            </h1>
            <p
              className="anim-rise mt-6 max-w-[540px] text-[17px] leading-relaxed text-[#c9ccd3] sm:text-lg"
              style={{ animationDelay: "60ms" }}
            >
              From business websites and e-commerce platforms to custom web applications, we help
              businesses across Tamil Nadu and Bengaluru build their digital presence.
            </p>
            <div
              className="anim-rise mt-8 flex flex-wrap gap-3 sm:gap-4"
              style={{ animationDelay: "120ms" }}
            >
              <PrimaryLink to="/contact">Start a Project</PrimaryLink>
              <Link to="/work" className={`${secondaryButton} bg-ink/40`}>
                Explore Our Work
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section id="services" className="scroll-mt-18 border-t border-border">
        <div className="page py-16 sm:py-20 lg:py-24">
          <SectionHeading
            eyebrow="SERVICES"
            title="What we build."
            copy="From business websites and online stores to custom software for your daily operations, we build around what your business actually needs."
          />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {services.map(([icon, title, text, href]) => (
              <Link
                key={href}
                to={href as string}
                data-card="service"
                className="focus-ring group glass-panel glow-card flex h-full flex-col p-6"
              >
                <IconBox icon={icon} />
                <h3 className="mt-5 text-xl font-semibold leading-snug">{title}</h3>
                <p className="mt-2 leading-relaxed text-bone-2">{text}</p>
                <span className="mt-auto pt-5 text-[15px] font-medium text-cobalt underline-offset-4 group-hover:underline">
                  Learn more
                </span>
              </Link>
            ))}
          </div>
          <div className="mt-10 flex justify-center">
            <SecondaryLink to="/services">View all services</SecondaryLink>
          </div>
        </div>
      </section>

      <section id="about" className="relative scroll-mt-18 bg-section">
        <CurveTop />
        <div className="page py-16 sm:py-20 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-16">
            <div>
              <Eyebrow>ABOUT</Eyebrow>
              <h2 className="mt-4 text-[34px] font-semibold leading-[1.12] tracking-tight sm:text-[48px] lg:text-[38px] xl:text-[42px]">
                Small team.
                <br />
                Direct communication.
                <br />
                Serious about
                <br />
                the details.
              </h2>
              <p className="mt-6 max-w-[460px] text-[17px] leading-relaxed text-bone-2">
                Greybox is an independent web development studio building thoughtful, high-quality
                websites and digital experiences for businesses and growing teams.
              </p>
              <div className="mt-8">
                <SecondaryLink to="/contact">Work with Greybox</SecondaryLink>
              </div>
            </div>
            <div className="grid min-h-[460px] grid-cols-2 sm:min-h-[580px] lg:min-h-[620px]">
              {team.map((member, index) => (
                <TeamPortrait key={member.name} member={member} number={index + 1} />
              ))}
            </div>
          </div>

          <div className="mt-12 flex items-start gap-4 border-t border-border pt-8 lg:mt-16">
            <IconBox icon={Handshake} />
            <div>
              <p className="text-lg font-medium leading-snug">Two people. One shared standard.</p>
              <p className="mt-1 max-w-[680px] leading-relaxed text-bone-2">
                Different strengths, same goal — creating simple, effective, and meaningful digital
                experiences.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="work" className="scroll-mt-18 border-t border-border">
        <div className="page py-16 sm:py-20 lg:py-24">
          <SectionHeading eyebrow="WORK" title="Selected work." />
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {visibleProjects.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </div>
          <div className="mt-10 flex justify-center">
            <SecondaryLink to="/work">
              View {projects.length - visibleProjects.length} more projects
            </SecondaryLink>
          </div>
        </div>
      </section>

      <section id="process" className="relative scroll-mt-18 bg-section">
        <CurveTop variant={1} />
        <div className="page py-16 sm:py-20 lg:py-24">
          <SectionHeading eyebrow="PROCESS" title="A clear path from requirements to launch." />
          <StepPath
            columns={3}
            steps={processSteps.map(([number, heading, text], index) => {
              const [label, title = heading] = heading.split(" — ");
              return { number, icon: stepIcons[index] ?? Rocket, label, title, text };
            })}
          />
        </div>
      </section>

      <section id="why" className="scroll-mt-18 border-t border-border">
        <div className="page py-16 sm:py-20 lg:py-24">
          <SectionHeading eyebrow="WHY GREYBOX" title="Thoughtful work. Clear communication." />
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:gap-6">
            {reasons.map(([icon, title, text]) => (
              <div key={title} data-card="why" className="glass-panel flex gap-5 p-6">
                <IconBox icon={icon} />
                <div>
                  <h3 className="text-xl font-semibold leading-snug">{title}</h3>
                  <p className="mt-2 leading-relaxed text-bone-2">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="client-notes" className="relative scroll-mt-18 bg-section">
        <CurveTop />
        <div className="page py-16 sm:py-20 lg:py-24">
          <div className="glass-panel grid gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_1.3fr] lg:gap-16 lg:p-12">
            <div className="flex flex-col items-start">
              <Eyebrow>CLIENT NOTES</Eyebrow>
              <h2
                id="client-notes"
                className="mt-3 text-balance text-[32px] font-semibold leading-[1.15] tracking-tight sm:text-[40px]"
              >
                Building the first partnerships.
              </h2>
              <div className="mt-8 max-lg:hidden">
                <PrimaryLink to="/contact">Start a project</PrimaryLink>
              </div>
            </div>
            <div className="space-y-4 text-[17px] leading-relaxed text-bone-2">
              <p className="text-bone">Greybox is currently building its client portfolio.</p>
              <p>
                Rather than filling this space with made-up testimonials, we are keeping it open for
                the real voices of the businesses we work with next.
              </p>
              <p>
                If you have a project in mind, we would love to build something worth talking about.
              </p>
            </div>
            <div className="lg:hidden">
              <PrimaryLink to="/contact">Start a project</PrimaryLink>
            </div>
          </div>
        </div>
      </section>

      <section id="contact" className="scroll-mt-18 border-t border-border">
        <div className="page py-16 sm:py-20 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
            <div className="lg:py-4">
              <Eyebrow>CONTACT</Eyebrow>
              <h2 className="mt-4 max-w-xl text-balance text-[42px] font-semibold leading-[1.04] tracking-tight sm:text-6xl">
                Let’s build something <span className="text-cobalt">great.</span>
              </h2>
              <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-bone-2 sm:text-lg">
                Have a project in mind? Tell us what you’re looking to build, and let’s start the
                conversation.
              </p>
              <ul className="mt-8 grid gap-4">
                {contactSteps.map(([icon, text]) => (
                  <li key={text} className="flex items-center gap-4 text-[17px]">
                    <IconBox icon={icon} />
                    {text}
                  </li>
                ))}
              </ul>
              <div className="mt-9 flex flex-wrap gap-3">
                <a
                  href={CONTACT.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={secondaryButton}
                >
                  <MessageCircle size={18} strokeWidth={1.75} aria-hidden /> Chat on WhatsApp
                </a>
                <a href={`mailto:${CONTACT.email}`} className={secondaryButton}>
                  <Mail size={18} strokeWidth={1.75} aria-hidden /> Email Greybox
                </a>
              </div>
            </div>
            <EnquiryCard
              eyebrow="READY TO TALK?"
              title="Start a project"
              copy="Share a few details about your project and we’ll help you figure out the right direction."
            />
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:mt-16 lg:grid-cols-3 lg:gap-6">
            <ContactCard
              href={`tel:${CONTACT.rokith.phoneNumber}`}
              icon={Phone}
              label={CONTACT.rokith.name}
              value={CONTACT.rokith.displayNumber}
            />
            <ContactCard
              href={`tel:${CONTACT.murasolimaran.phoneNumber}`}
              icon={Phone}
              label={CONTACT.murasolimaran.name}
              value={CONTACT.murasolimaran.displayNumber}
            />
            <ContactCard
              href={`mailto:${CONTACT.email}`}
              icon={Mail}
              label="Email"
              value={CONTACT.email}
            />
          </div>
        </div>
      </section>

      <section id="faq" className="relative scroll-mt-18 bg-section">
        <CurveTop variant={1} />
        <div className="page grid gap-10 py-16 sm:py-20 lg:grid-cols-[1fr_2fr] lg:gap-16 lg:py-24">
          <SectionHeading eyebrow="FAQ" title="Common questions." align="left" />
          <div className="glass-panel divide-y divide-border px-5 sm:px-7">
            {faqs.map(([question, answer], index) => {
              const id = `faq-${index + 1}`;
              return (
                <FaqItem
                  key={question}
                  id={id}
                  question={question}
                  answer={answer}
                  active={activeFaq === id}
                  onToggle={() => setActiveFaq((current) => (current === id ? null : id))}
                />
              );
            })}
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}

/** Tall portrait with the text over the photo. Both cards keep their text on the same lines. */
function TeamPortrait({ member, number }: { member: Member; number: number }) {
  const social =
    "focus-ring grid size-11 place-items-center rounded-full border border-white/20 text-bone transition-colors hover:border-cobalt hover:text-cobalt";
  return (
    <article className="relative flex min-w-0 flex-col justify-end overflow-hidden rounded-br-[50px] rounded-tl-[50px] border border-white/80 bg-ink">
      <img
        src={member.tallPhoto}
        alt={`${member.name} — Greybox`}
        width={660}
        height={1100}
        loading="lazy"
        decoding="async"
        className="absolute inset-x-0 top-0 aspect-[3/5] w-full object-cover object-top sm:aspect-auto sm:h-full"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-[64%] bg-gradient-to-t from-black via-black/80 to-transparent max-sm:from-55% max-sm:via-80%"
      />
      <span className="absolute left-5 top-5 text-xs tracking-[0.2em] text-white/80 sm:left-6">
        {String(number).padStart(2, "0")}
      </span>
      <div className="relative px-3.5 pb-5 sm:px-6 sm:pb-7">
        <h3 className="text-[15px] font-semibold leading-tight sm:text-[22px]">{member.name}</h3>
        <p className="mt-2 min-h-8 text-xs uppercase leading-4 tracking-[0.06em] text-bone/75 sm:min-h-0 sm:tracking-[0.12em]">
          {member.role}
        </p>
        <p className="mt-3 min-h-[120px] text-[13px] leading-5 text-bone/80 sm:min-h-[66px] sm:text-sm lg:max-xl:min-h-[88px] sm:leading-[22px]">
          {member.bio}
        </p>
        <div className="mt-4 flex gap-3">
          <a
            href={member.linkedin}
            target="_blank"
            rel="noreferrer"
            aria-label={`${member.name} on LinkedIn`}
            className={social}
          >
            <Linkedin size={18} strokeWidth={1.75} aria-hidden />
          </a>
          <a
            href={member.github}
            target="_blank"
            rel="noreferrer"
            aria-label={`${member.name} on GitHub`}
            className={social}
          >
            <Github size={18} strokeWidth={1.75} aria-hidden />
          </a>
        </div>
      </div>
    </article>
  );
}

/** Shown once per visit, then remembered until the browser tab is closed. */
function WelcomeModal() {
  const [state, setState] = useState<"hidden" | "open" | "closing">("hidden");

  useEffect(() => {
    try {
      if (sessionStorage.getItem("gb-welcome")) return;
      sessionStorage.setItem("gb-welcome", "1");
    } catch {
      return; // Storage is blocked: better no popup than one on every page load.
    }
    setState("open");
  }, []);

  useEffect(() => {
    if (state === "hidden") return;
    if (state === "closing") {
      const timer = window.setTimeout(() => setState("hidden"), 200);
      return () => window.clearTimeout(timer);
    }
    const close = () => setState("closing");
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const timer = window.setTimeout(close, 4000);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", close, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", close);
    };
  }, [state]);

  if (state === "hidden") return null;
  return (
    <div
      className={`fixed inset-0 z-[600] grid place-items-center p-4 transition-opacity duration-200 ${state === "closing" ? "opacity-0" : "opacity-100"}`}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close welcome message"
        onClick={() => setState("closing")}
        className="absolute inset-0 cursor-default bg-ink/60"
      />
      <section
        role="dialog"
        aria-labelledby="welcome-heading"
        className="glass-panel anim-rise relative w-full max-w-[460px] p-6 sm:p-8"
      >
        <button
          type="button"
          aria-label="Close welcome message"
          onClick={() => setState("closing")}
          className="focus-ring absolute right-4 top-4 grid size-11 place-items-center rounded-full text-bone-2 transition-colors hover:text-cobalt"
        >
          <X size={20} strokeWidth={1.75} aria-hidden />
        </button>
        <p className="pr-12 text-sm leading-6 text-cobalt">Welcome to Greybox</p>
        <h2
          id="welcome-heading"
          className="mt-3 max-w-[14ch] text-[28px] font-semibold leading-tight tracking-tight sm:text-[32px]"
        >
          What does your business need?
        </h2>
        <p className="mt-4 leading-relaxed text-bone-2">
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
    <div>
      <h3>
        <button
          id={`${id}-trigger`}
          type="button"
          aria-expanded={active}
          aria-controls={`${id}-content`}
          onClick={onToggle}
          className={`focus-ring flex min-h-16 w-full cursor-pointer items-center justify-between gap-6 rounded py-4 text-left text-lg font-medium leading-snug transition-colors hover:text-cobalt ${active ? "text-cobalt" : ""}`}
        >
          {question}
          <ChevronDown
            size={20}
            strokeWidth={1.75}
            aria-hidden
            className={`shrink-0 transition-[rotate] duration-200 ${active ? "rotate-180 text-cobalt" : "text-bone-2"}`}
          />
        </button>
      </h3>
      <div
        id={`${id}-content`}
        role="region"
        aria-labelledby={`${id}-trigger`}
        inert={!active}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${active ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
      >
        <div className="overflow-hidden">
          <p className="max-w-[68ch] pb-6 pt-1 leading-relaxed text-bone-2">{answer}</p>
        </div>
      </div>
    </div>
  );
}

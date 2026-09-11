import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Check, ChevronDown, Github, Linkedin, Mail, Menu, MessageCircle, Phone, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import heroImage from "@/assets/portfolio-hero.jpg";
import { CONTACT } from "@/lib/contact";
import { projects, type Project } from "@/lib/projects";
import { SITE_URL } from "@/lib/seo";

const WHATSAPP_URL = CONTACT.whatsappUrl;

const services = [
  ["01", "Business Websites", "Professional websites designed to communicate your business clearly, build trust, and turn visitors into enquiries."],
  ["02", "Landing Pages", "Focused landing pages built around a specific offer, campaign, service, or conversion goal."],
  ["03", "Website Redesigns", "Modernize an existing website with better structure, responsive design, usability, performance, and visual consistency."],
  ["04", "Web Applications", "Custom web interfaces, dashboards, workflows, and customer-facing applications built around specific requirements."],
  ["05", "Custom Development", "APIs, integrations, authentication, databases, forms, and other custom functionality required to make the website or product work."],
] as const;

const processSteps = [
  ["01", "DISCOVER — Requirements & Goals", "Understanding the problem, the users, and what success actually looks like before any design or code begins."],
  ["02", "PLAN — Strategy & Structure", "Mapping the technical architecture, database schema, and product roadmap — turning requirements into a concrete build plan."],
  ["03", "DESIGN — UI/UX & Experience", "Designing interfaces that are premium and functional — wireframes, prototypes, and a component system that scales with the product."],
  ["04", "BUILD — Development & Integration", "Full-stack development — frontend, backend, database, and API — built and integrated as one working product, not separate pieces stitched together later."],
  ["05", "REFINE — Testing & Optimization", "Cross-browser and cross-device testing, performance tuning, accessibility checks, and bug fixes before anything reaches production."],
  ["06", "LAUNCH — Deployment & Handover", "Production deployment, monitoring and error tracking setup, and clean documentation — so the product keeps running reliably after handover."],
] as const;

const faqs = [
  ["What does a typical project involve?", "We start by understanding your business, goals, audience, content, and requirements. From there, we plan the structure, design the experience, build the website, test it across devices, and handle the final deployment."],
  ["How much does a website cost?", "Project pricing depends on the number of pages, design requirements, functionality, integrations, and technical complexity. After understanding the scope, we provide a clear project quote before development begins."],
  ["How long does a website take to build?", "The timeline depends on the project's scope and how quickly content, feedback, and approvals are provided. A focused website can move relatively quickly, while larger websites and custom applications require more planning and development time."],
  ["Do you work with existing websites?", "Yes. We can redesign or improve an existing website, including its structure, UI, responsiveness, performance, accessibility, and overall user experience."],
  ["Do you build responsive websites?", "Yes. Websites are designed and tested for desktop, tablet, and mobile screen sizes so the experience remains usable and consistent across devices."],
  ["Can you build custom functionality?", "Yes. Depending on the requirement, we can build custom forms, dashboards, authentication, APIs, database-backed functionality, integrations, and other web application features."],
  ["Do you handle backend development?", "Yes. When a project requires it, we can handle the backend, API integration, database design, authentication, and related infrastructure alongside the frontend."],
  ["Do you handle deployment?", "Yes. Deployment, production configuration, domain setup, and the final handover can be included as part of the project."],
  ["Can I provide my own design?", "Yes. If you already have a Figma design, brand system, wireframes, or another approved design, we can work from it and handle the development and deployment."],
  ["How do we get started?", "Send us a few details about your business, what you want to build, and what you need help with. We will review the requirements and discuss the appropriate next steps."],
] as const;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Web Design & Development Studio in Chennai | Greybox" },
      { name: "description", content: "Greybox is an independent web design and development studio in Chennai, building business websites, landing pages, web applications, redesigns, and custom digital experiences." },
      { name: "robots", content: "index,follow" },
      { property: "og:title", content: "Greybox | Web Design & Development Studio in Chennai" },
      { property: "og:description", content: "Thoughtful web design and development for businesses and growing teams in Chennai and remotely." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: SITE_URL },
      { property: "og:site_name", content: "Greybox" },
      { property: "og:image", content: `${SITE_URL}/greybox-logo.png` },
      { property: "og:image:width", content: "1254" },
      { property: "og:image:height", content: "1254" },
      { property: "og:image:type", content: "image/png" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Greybox | Web Design & Development Studio in Chennai" },
      { name: "twitter:description", content: "Thoughtful web design and development for businesses and growing teams in Chennai and remotely." },
      { name: "twitter:image", content: `${SITE_URL}/greybox-logo.png` },
    ],
    links: [{ rel: "canonical", href: SITE_URL }],
  }),
  component: Portfolio,
});

function Portfolio() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [theme, setTheme] = useState("signal-blue");
  const [activeFaq, setActiveFaq] = useState<string | null>(null);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);
  const visibleProjects = showAll ? projects : projects.slice(0, 6);
  const themeAttribute = theme === "signal-blue" ? undefined : theme;

  return (
    <div data-theme={themeAttribute} className="min-h-screen overflow-x-hidden bg-ink text-bone selection:bg-cobalt/30">
      <WelcomeModal />
      <header>
      <nav className="sticky top-0 z-40 border-b border-bone/10 bg-ink/80 backdrop-blur-xl" aria-label="Main navigation">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 sm:px-6">
          <a href="#home" className="flex items-center gap-4 text-xl font-semibold tracking-tight" onClick={closeMenu}>
            <img src="/greybox-logo.png" alt="Greybox logo" width="40" height="40" className="size-9 rounded-xl" />
            <span>Greybox<span className="text-cobalt">.</span></span>
          </a>
          <div className="hidden items-center gap-8 text-sm text-bone-2 md:flex">
            <a href="#work" className="transition hover:text-bone">Work</a><a href="#services" className="transition hover:text-bone">Services</a><a href="#about" className="transition hover:text-bone">About</a><a href="#process" className="transition hover:text-bone">Process</a><a href="#faq" className="transition hover:text-bone">FAQ</a><a href="#contact" className="transition hover:text-bone">Contact</a>
          </div>
          <div className="flex items-center gap-3">
            <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="hidden h-10 items-center gap-2 rounded-xl border border-bone/15 px-4 text-sm transition hover:border-cobalt/50 hover:text-cobalt sm:inline-flex">Start a project</a>
            <button type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)} className="grid size-10 place-items-center rounded-xl border border-bone/15 transition hover:border-cobalt/50">{menuOpen ? <X size={18} /> : <Menu size={18} />}</button>
          </div>
        </div>
      </nav>

      <div className={`fixed inset-0 z-50 transition ${menuOpen ? "pointer-events-auto visible" : "pointer-events-none invisible"}`} aria-hidden={!menuOpen}>
        <button type="button" aria-label="Close menu" onClick={closeMenu} className="absolute inset-0 bg-ink/70" />
        <aside className={`absolute right-0 top-0 flex h-full w-[min(88vw,420px)] flex-col border-l border-bone/10 bg-ink px-7 py-6 transition-transform duration-300 ${menuOpen ? "translate-x-0" : "translate-x-full"}`}>
          <div className="flex items-center justify-between border-b border-bone/10 pb-6"><span className="font-mono text-[10px] uppercase tracking-[0.2em] text-bone-2">Navigation</span><button type="button" aria-label="Close navigation" onClick={closeMenu} className="grid size-10 place-items-center rounded-xl border border-bone/15"><X size={18} /></button></div>
          <div className="flex flex-1 flex-col justify-center gap-5">{[["Home", "home"], ["Work", "work"], ["Services", "services"], ["About", "about"], ["Process", "process"], ["FAQ", "faq"], ["Contact", "contact"]].map(([item, id]) => <a key={id} href={`#${id}`} onClick={closeMenu} className="text-3xl font-semibold tracking-tight transition hover:text-cobalt">{item}</a>)}</div>
          <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" onClick={closeMenu} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-cobalt font-medium text-ink transition hover:bg-bone">Start a project <ArrowUpRight size={16} /></a>
        </aside>
      </div>
      </header>

      <main>
        <section id="home" className="relative overflow-hidden">
          <img src={heroImage} alt="Dark developer workspace with a glowing interface on a monitor" width={1600} height={912} loading="eager" fetchPriority="high" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-35" />
          <div className="absolute inset-0 bg-ink/55" />
          <div className="relative mx-auto max-w-[1200px] px-4 pb-20 pt-24 text-center sm:px-6 lg:pb-8 lg:pt-8">
            <h1 className="anim-rise mx-auto mt-10 max-w-5xl text-balance text-[clamp(3rem,8vw,6.5rem)] font-semibold leading-[0.95] tracking-tight" style={{ animationDelay: "80ms" }}>We build digital products, start to <span className="text-cobalt">finish.</span></h1>
            <p className="anim-rise mx-auto mt-10 max-w-[48ch] text-lg leading-relaxed text-bone-2" style={{ animationDelay: "160ms" }}>We design, build, and deploy fast, reliable web products — frontend, backend, and everything between — for founders, startups, and growing teams.</p>
            <div className="anim-rise mt-12 flex flex-wrap items-center justify-center gap-4" style={{ animationDelay: "240ms" }}><a href="#work" className="inline-flex h-12 items-center gap-2 rounded-xl bg-bone px-6 font-medium text-ink transition hover:bg-cobalt hover:text-bone">View our work <span className="font-mono text-sm">→</span></a><a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-xl border border-bone/15 px-6 text-bone transition hover:border-cobalt/60 hover:text-cobalt">Start a project <ArrowUpRight size={16} /></a></div>
          </div>
        </section>

        <section id="work" className="mx-auto max-w-[1200px] scroll-mt-16 px-4 py-24 sm:px-6 lg:px-8"><SectionHeading eyebrow="WORK" title="Selected work." /><div className="mt-12 grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">{visibleProjects.map((project, index) => <ProjectCard key={project.slug} project={project} delay={index * 60} />)}</div><div className="mt-10 flex justify-center">{projects.length > 6 && !showAll && <button type="button" onClick={() => setShowAll(true)} className="h-12 rounded-xl border border-bone/15 px-6 text-sm transition hover:border-cobalt/60 hover:text-cobalt">View more</button>}</div></section>

        <section id="about" className="scroll-mt-16 border-t border-bone/10"><div className="mx-auto grid max-w-[1200px] gap-12 px-4 py-24 sm:px-6 lg:px-8 lg:grid-cols-12"><div className="min-w-0 lg:col-span-4"><SectionHeading eyebrow="ABOUT" title="Small team. Direct communication. Serious about the details." /></div><div className="min-w-0 lg:col-span-8"><p className="mx-auto max-w-[56ch] text-center text-lg leading-relaxed text-bone-2 lg:text-left">Greybox is an independent web development studio focused on building thoughtful, high-quality digital experiences for businesses and growing teams.</p><p className="mx-auto mt-5 max-w-[56ch] text-center text-lg leading-relaxed text-bone-2 lg:text-left">From the first conversation to final deployment, we keep the process clear, collaborative, and focused on the details that make a website work — from structure and usability to responsive behavior, performance, and polish.</p><div className="mt-10 grid items-stretch gap-6 md:grid-cols-2"><InfoPanel label="Focus">Business websites, landing pages, web applications, redesigns, and custom digital experiences.</InfoPanel><InfoPanel label="Availability">Currently accepting a limited number of new projects.</InfoPanel><InfoPanel className="md:col-span-2" label="Location">Based in Chennai, India. Working with clients remotely.</InfoPanel></div></div></div></section>

        <section id="services" className="scroll-mt-16 border-t border-bone/10"><div className="mx-auto max-w-[1200px] px-4 py-24 sm:px-6 lg:px-8"><SectionHeading eyebrow="SERVICES" title="What we build." /><p className="mx-auto mt-6 max-w-2xl text-center leading-relaxed text-bone-2">From focused business websites to custom web applications, we build digital experiences around the actual needs of the business.</p><div className="mt-12 grid items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">{services.map(([number, title, text]) => <NumberedCard key={number} number={number} title={title} text={text} />)}</div></div></section>

        <section id="skills" className="scroll-mt-16 bg-ink-2"><div className="mx-auto max-w-[1200px] px-4 py-24 sm:px-6 lg:px-8"><SectionHeading eyebrow="STACK" title="A focused product engineering toolkit." /><div className="mt-12 grid gap-10 text-left sm:grid-cols-2 sm:text-center lg:grid-cols-3">{[{ title: "Frontend", items: ["React", "TypeScript", "Next.js", "Tailwind"] }, { title: "Backend", items: ["Node.js", "Express / Fastify", "REST & GraphQL APIs", "Authentication"] }, { title: "Database & Infra", items: ["PostgreSQL", "Supabase", "MongoDB", "Docker"] }, { title: "Tools", items: ["Vite", "Figma", "Git", "Storybook"] }, { title: "Design", items: ["Systems", "Typography", "Motion", "Accessibility"] }, { title: "Other", items: ["CSS", "Testing", "Code review", "Performance"] }].map((group) => <div key={group.title} className="min-w-0"><p className="font-semibold">{group.title}</p><ul className="mt-4 space-y-2 text-sm text-bone-2">{group.items.map((item) => <li key={item} className="flex items-center justify-start gap-2 sm:justify-center"><span className="size-1 shrink-0 rounded-full bg-cobalt" />{item}</li>)}</ul></div>)}</div></div></section>

        <section id="process" className="scroll-mt-16 border-t border-bone/10"><div className="mx-auto max-w-[1200px] px-4 py-24 sm:px-6 lg:px-8"><SectionHeading eyebrow="PROCESS" title="A clear path from requirements to launch." /><div className="mt-12 grid items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">{processSteps.map(([number, title, text]) => <NumberedCard key={number} number={number} title={title} text={text} />)}</div></div></section>

        <section id="why" className="border-t border-bone/10"><div className="mx-auto max-w-[1200px] px-4 py-24 sm:px-6"><SectionHeading eyebrow="WHY GREYBOX" title="Thoughtful work. Clear communication." /><div className="mx-auto mt-10 grid max-w-5xl gap-8 text-center md:grid-cols-2"><ValuePoint title="Direct collaboration" text="You work directly with the person designing and building your project, keeping communication simple and decisions clear." /><ValuePoint title="Built around your business" text="Every project starts with understanding your goals, audience, content, and requirements instead of forcing your business into a generic template." /><ValuePoint title="One clear process" text="Requirements, planning, design, development, testing, and deployment follow one structured process from beginning to launch." /><ValuePoint title="Built to last" text="Responsive layouts, accessibility, performance, maintainability, and clean implementation are considered throughout the build." /></div></div></section>

        <section aria-label="Client notes" className="border-t border-bone/10 bg-ink-2"><div className="mx-auto max-w-[1200px] px-4 py-24 sm:px-6"><SectionHeading eyebrow="CLIENT NOTES" title="Building the first partnerships." /><div className="glass-panel mx-auto mt-10 max-w-3xl rounded-xl p-6 text-center"><p className="leading-relaxed text-bone-2">Greybox is currently building its client portfolio.</p><p className="mt-4 leading-relaxed text-bone-2">Rather than filling this space with made-up testimonials, we are keeping it open for the real voices of the businesses we work with next.</p><p className="mt-4 leading-relaxed text-bone-2">If you have a project in mind, we would love to build something worth talking about.</p><a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-cobalt px-6 font-medium text-ink transition hover:bg-bone">Start a project <ArrowUpRight size={16} /></a></div></div></section>

        <section id="social" className="bg-ink-2"><div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-8 px-4 py-24 text-center sm:px-6 md:flex-row md:items-center md:text-left"><SectionHeading eyebrow="FIND US" title="See the code, not just the screenshots." /><div className="flex flex-wrap justify-center gap-3 md:justify-end"><SocialLink href="https://github.com" label="GitHub — see our code" icon={<Github size={16} />} /><SocialLink href="https://linkedin.com" label="LinkedIn — follow Greybox" icon={<Linkedin size={16} />} /></div></div></section>

        <section id="contact" className="scroll-mt-16 border-t border-bone/10"><div className="mx-auto max-w-[1200px] px-4 py-28 text-center sm:px-6 lg:px-8"><div className="font-mono text-[11px] uppercase tracking-[0.28em] text-cobalt">CONTACT</div><h2 className="mt-6 text-balance text-5xl font-semibold leading-none tracking-tight lg:text-6xl">Have a project in mind?</h2><p className="mx-auto mt-6 max-w-2xl leading-relaxed text-bone-2">Tell us what you are building, what your business needs, and where you need help. We will review the details and get back to you with the next steps.</p><div className="mt-12 flex flex-wrap items-center justify-center gap-4"><a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-xl bg-cobalt px-6 font-medium text-ink transition hover:bg-bone">Start a project <ArrowUpRight size={16} /></a><a href={`mailto:${CONTACT.email}`} className="inline-flex h-12 items-center gap-2 rounded-xl border border-bone/15 px-6 transition hover:border-cobalt/60 hover:text-cobalt">Email Greybox <Mail size={16} /></a></div><div className="mx-auto mt-12 grid max-w-4xl gap-4 text-left sm:grid-cols-2 lg:grid-cols-3"><ContactDetail href={`tel:${CONTACT.rokith.phoneNumber}`} icon={<Phone size={17} />} label={CONTACT.rokith.name} value={CONTACT.rokith.displayNumber} /><ContactDetail href={`tel:${CONTACT.murasolimaran.phoneNumber}`} icon={<Phone size={17} />} label={CONTACT.murasolimaran.name} value={CONTACT.murasolimaran.displayNumber} /><ContactDetail href={`mailto:${CONTACT.email}`} icon={<Mail size={17} />} label="Email" value={CONTACT.email} /></div></div></section>
        
        <section id="faq" className="scroll-mt-16 border-t border-bone/10"><div className="mx-auto grid max-w-[1200px] gap-12 px-4 py-24 sm:px-6 lg:grid-cols-12"><div className="lg:col-span-4"><SectionHeading eyebrow="FAQ" title="Common questions." /></div><div className="divide-y divide-bone/10 border-y border-bone/10 lg:col-span-8">{faqs.map(([question, answer], index) => <FaqItem key={question} id={`faq-${index + 1}`} question={question} answer={answer} active={activeFaq === `faq-${index + 1}`} onToggle={() => setActiveFaq((current) => current === `faq-${index + 1}` ? null : `faq-${index + 1}`)} />)}</div></div></section>

      </main>

      <footer className="overflow-hidden border-t border-bone/10">
        <div className="mx-auto grid max-w-[1200px] grid-cols-2 gap-x-5 gap-y-10 px-4 py-12 sm:gap-x-8 sm:px-6 sm:py-14 md:grid-cols-4 md:gap-y-12 lg:grid-cols-6 lg:px-8">
          <div className="col-span-2 min-w-0 md:col-span-2 lg:col-span-2"><div className="text-xl font-semibold">Greybox<span className="text-cobalt">.</span></div><p className="mt-3 max-w-sm text-base leading-relaxed text-bone-2">Web design and development for businesses that want to move forward.</p><p className="mt-5 text-sm text-bone-2">Chennai, India · Working remotely</p><a href="#contact" className="group glass-panel mt-7 flex min-h-28 w-full items-center justify-between gap-4 rounded-xl p-5 transition hover:border-cobalt/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt sm:min-h-30 sm:p-6"><span className="min-w-0"><span className="block text-base font-medium">Let&apos;s build your next project</span><span className="mt-2 block max-w-sm text-sm leading-relaxed text-bone-2">Turn your ideas into a modern digital experience.</span></span><span className="grid size-10 shrink-0 place-items-center rounded-lg border border-bone/10 text-bone-2 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-cobalt"><ArrowUpRight size={19} /></span></a></div>
          <div className="min-w-0 md:col-span-1 lg:col-span-1">
          <FooterColumn title="Services" links={[["Business Websites", "#services"], ["Landing Pages", "#services"], ["Website Redesigns", "#services"], ["Web Applications", "#services"], ["Custom Development", "#services"]]} /></div><div className="min-w-0 md:col-span-1 lg:col-span-1">
          <FooterColumn title="Quick Links" links={[["Home", "#home"], ["Work", "#work"], ["About", "#about"], ["Process", "#process"], ["FAQ", "#faq"], ["Start a project", "#contact"]]} /></div><div className="min-w-0 md:col-span-2 lg:col-span-1"><div className="font-mono text-[11px] uppercase tracking-[0.2em] text-bone-2">Contact</div><div className="mt-5 space-y-3 text-sm text-bone-2"><a href={`tel:${CONTACT.rokith.phoneNumber}`} className="flex min-h-7 items-center gap-2 transition hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"><Phone size={16} className="shrink-0" /><span>Call us</span></a><a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="flex min-h-7 items-center gap-2 transition hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"><MessageCircle size={16} className="shrink-0" /><span>Chat on WhatsApp</span></a><a href={`mailto:${CONTACT.email}`} className="flex min-h-7 items-center gap-2 break-all transition hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"><Mail size={16} className="shrink-0" /><span>Email us</span></a></div></div><div className="min-w-0 md:col-span-2 lg:col-span-1"><div className="font-mono text-[11px] uppercase tracking-[0.2em] text-bone-2">Follow</div>
          <div className="mt-5 flex flex-wrap gap-3"><SocialIcon href="https://github.com" label="GitHub" icon={<Github size={16} />} /><SocialIcon href="https://linkedin.com" label="LinkedIn" icon={<Linkedin size={16} />} /></div><div className="mt-6"><div className="font-mono text-[11px] uppercase tracking-[0.2em] text-bone-2">Theme</div><div className="mt-3 flex flex-wrap gap-2">{[{ id: "signal-blue", label: "Blue" }, { id: "amber", label: "Amber" }, { id: "coral", label: "Coral" }].map((option) => <button key={option.id} type="button" aria-pressed={theme === option.id} onClick={() => setTheme(option.id)} className={`rounded-lg border px-2 py-1 text-xs transition ${theme === option.id ? "border-cobalt text-cobalt" : "border-bone/10 hover:border-bone/30"}`}>{option.label}</button>)}</div></div></div></div><div className="border-t border-bone/10"><div className="mx-auto grid max-w-[1200px] grid-cols-2 gap-x-4 gap-y-3 px-4 py-6 text-center font-mono text-xs leading-relaxed text-bone-2 sm:px-6 md:grid-cols-3 md:items-center md:text-left lg:px-8"><span className="col-span-2 md:col-span-1">© 2026 Greybox. All rights reserved.</span><div className="col-span-2 flex flex-wrap justify-center gap-x-4 gap-y-2 md:col-span-1"><a href="/privacy-policy" className="transition hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">Privacy Policy</a><a href="/terms-and-conditions" className="transition hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">Terms and Conditions</a></div><span className="col-span-2 text-center md:col-span-1 md:text-right">Designed by <span className="text-bone">Greybox<span className="text-cobalt">.</span></span></span></div>
        </div>
      </footer>
      <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" aria-label="Start a project with Greybox on WhatsApp" className="fixed bottom-6 right-6 z-30 grid size-12 place-items-center rounded-full bg-cobalt text-ink shadow-lg shadow-cobalt/20 transition hover:-translate-y-1 hover:bg-bone"><MessageCircle size={20} /></a>
    </div>
  );
}

function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) { return <div className="mx-auto text-center"><div className="font-mono text-[11px] uppercase tracking-[0.28em] text-cobalt">{eyebrow}</div><h2 className="mx-auto mt-3 max-w-[24ch] text-4xl font-semibold leading-tight tracking-tight lg:text-5xl">{title}</h2></div>; }
function FooterColumn({ title, links }: { title: string; links: readonly (readonly [string, string])[] }) { return <div className="min-w-0"><div className="font-mono text-[11px] uppercase tracking-[0.2em] text-bone-2">{title}</div><div className="mt-5 flex flex-col gap-3 text-sm text-bone-2">{links.map(([label, href]) => <a key={label} href={href} className="min-h-7 transition hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">{label}</a>)}</div></div>; }
function InfoPanel({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) { return <div className={`glass-panel rounded-xl p-6 text-center ${className}`}><div className="font-mono text-[11px] uppercase tracking-[0.2em] text-bone-2">{label}</div><div className="mt-3 text-lg">{children}</div></div>; }
function NumberedCard({ number, title, text }: { number: string; title: string; text: string }) { return <div className="glass-panel flex min-h-52 flex-col rounded-xl p-6 transition hover:-translate-y-1 hover:border-cobalt/40"><span className="font-mono text-3xl text-bone-2/30">{number}</span><h3 className="mt-6 text-lg font-semibold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-bone-2">{text}</p></div>; }
function ValuePoint({ title, text }: { title: string; text: string }) { return <div className="flex gap-3 text-left leading-relaxed text-bone-2"><Check size={17} className="mt-1 shrink-0 text-cobalt" /><p><span className="font-medium text-bone">{title}</span><br />{text}</p></div>; }
function SocialLink({ href, label, icon }: { href: string; label: string; icon: ReactNode }) { return <a href={href} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-xl border border-bone/15 px-5 text-sm transition hover:border-cobalt/60 hover:text-cobalt">{icon}{label}</a>; }
function SocialIcon({ href, label, icon }: { href: string; label: string; icon: ReactNode }) { return <a href={href} target="_blank" rel="noreferrer" aria-label={label} className="grid size-10 place-items-center rounded-xl border border-bone/15 transition hover:border-cobalt/60 hover:text-cobalt">{icon}</a>; }
function ContactDetail({ href, icon, label, value }: { href: string; icon: ReactNode; label: string; value: string }) { return <a href={href} className="glass-panel flex min-w-0 items-start gap-3 rounded-xl p-5 transition hover:border-cobalt/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"><span className="mt-0.5 shrink-0 text-cobalt">{icon}</span><span className="min-w-0"><span className="block font-medium text-bone">{label}</span><span className="mt-1 block break-words text-sm text-bone-2">{value}</span></span></a>; }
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
      className={`relative w-full max-w-[440px] rounded-xl border border-white bg-black p-6 transition-[opacity,transform] duration-300 motion-reduce:duration-0 ${
        closing
          ? "translate-y-1.5 scale-[0.98] opacity-0"
          : "translate-y-0 scale-100 opacity-100"
      }`}
    >
      <button
        type="button"
        aria-label="Close welcome message"
        onClick={close}
        className="absolute right-3 top-3 grid size-9 place-items-center rounded-lg border border-bone/10 text-bone-2 transition hover:border-cobalt/60 hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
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
function FaqItem({ id, question, answer, active, onToggle }: { id: string; question: string; answer: string; active: boolean; onToggle: () => void }) { return <div className="py-6"><button id={`${id}-trigger`} type="button" aria-expanded={active} aria-controls={`${id}-content`} onClick={onToggle} className="flex w-full cursor-pointer items-center justify-between gap-6 text-left text-lg"><span>{question}</span><ChevronDown size={18} className={`shrink-0 text-bone-2 transition-transform duration-200 ${active ? "rotate-180" : ""}`} /></button><div id={`${id}-content`} role="region" aria-labelledby={`${id}-trigger`} className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${active ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}><div className="overflow-hidden"><p className="mt-4 max-w-[60ch] leading-relaxed text-bone-2">{answer}</p></div></div></div>; }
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

  return <a href={project.href} target="_blank" rel="noreferrer" className="group glass-panel anim-rise flex h-full flex-col rounded-xl p-4 transition hover:border-cobalt/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt" style={{ animationDelay: `${delay}ms` }} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}><div className="relative aspect-video overflow-hidden rounded-xl bg-ink-2">{images.map((image, index) => <img key={`${project.slug}-${image}`} src={image} alt={`${project.name} interface view ${index + 1}`} width={1024} height={768} loading="lazy" decoding="async" className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-200 ${index === activeImage ? "opacity-100" : "opacity-0"}`} />)}<span className="absolute left-3 top-3 font-mono text-[10px] text-bone-2/80">{project.number} / {String(projects.length).padStart(2, "0")}</span>{images.length > 1 && <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5" aria-label={`Image ${activeImage + 1} of ${images.length}`}>{images.map((image, index) => <span key={image} aria-hidden="true" className={`size-1.5 rounded-full border border-bone transition ${index === activeImage ? "bg-bone" : "bg-transparent"}`} />)}</div>}</div><div className="flex items-start justify-between pt-5"><div><h3 className="text-lg font-semibold">{project.name}</h3><p className="mt-1 text-sm text-bone-2">{project.description}</p></div><ArrowUpRight size={55} className="text-bone-2 transition group-hover:text-cobalt" /></div><div className="mt-4 flex flex-wrap gap-1.5">{project.features.map((feature) => <span key={feature} className="rounded-xl border border-bone/10 px-2 py-1 font-mono text-[11px]">{feature}</span>)}</div></a>;
}

import { Link } from "@tanstack/react-router";
import {
  Bike,
  CalendarCheck,
  Camera,
  Car,
  CarFront,
  Coffee,
  Dumbbell,
  Gem,
  Github,
  HardHat,
  Linkedin,
  Scissors,
  Shirt,
  ShoppingCart,
  Stethoscope,
  Trophy,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { COVER, type Project } from "@/lib/projects";
import type { Member } from "@/lib/team";
import { HeroCurve } from "./curves";

type Page = "/work" | "/services" | "/about" | "/contact";

/* ---------------------------------------------------------------------- */
/* Buttons                                                                */
/* ---------------------------------------------------------------------- */

const button =
  "focus-ring inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 font-medium transition-[color,background-color,border-color,box-shadow] duration-200";
export const primaryButton = `${button} bg-cobalt text-ink hover:bg-accent-hover hover:shadow-[0_8px_26px_-8px_rgb(61_139_255/65%)]`;
export const secondaryButton = `${button} border border-border-strong text-bone hover:border-cobalt/60 hover:text-cobalt`;

export const PrimaryLink = ({ to, children }: { to: Page; children: ReactNode }) => (
  <Link to={to} className={primaryButton}>
    {children}
  </Link>
);

export const SecondaryLink = ({ to, children }: { to: Page; children: ReactNode }) => (
  <Link to={to} className={secondaryButton}>
    {children}
  </Link>
);

/* ---------------------------------------------------------------------- */
/* Headings and icons                                                     */
/* ---------------------------------------------------------------------- */

/** The small blue label above a title. */
export const Eyebrow = ({ children }: { children: ReactNode }) => (
  <p className="font-mono text-[13px] uppercase leading-5 tracking-[0.18em] text-cobalt">
    {children}
  </p>
);

export function SectionHeading({
  eyebrow,
  title,
  copy,
  align = "center",
}: {
  eyebrow: string;
  title: ReactNode;
  copy?: string;
  align?: "center" | "left";
}) {
  return (
    <div className={align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-3 text-balance text-[32px] font-semibold leading-[1.15] tracking-tight sm:text-[40px] lg:text-[44px]">
        {title}
      </h2>
      {copy && (
        <p
          className={`mt-5 max-w-2xl text-balance text-[17px] leading-relaxed text-bone-2 ${align === "center" ? "mx-auto" : ""}`}
        >
          {copy}
        </p>
      )}
    </div>
  );
}

/** Every icon in a card sits in this box. */
export const IconBox = ({ icon: Icon }: { icon: LucideIcon }) => (
  <span
    aria-hidden
    className="grid size-11 shrink-0 place-items-center rounded-[10px] border border-cobalt/25 bg-cobalt/10 text-cobalt"
  >
    <Icon size={20} strokeWidth={1.75} />
  </span>
);

export function PageHero({
  eyebrow,
  title,
  copy,
  actions,
}: {
  eyebrow: string;
  title: string;
  copy: string;
  actions?: ReactNode;
}) {
  return (
    <section className="relative border-b border-border">
      <HeroCurve />
      <div className="page relative py-14 sm:py-16 lg:pb-24 lg:pt-20">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-4 max-w-4xl text-balance text-4xl font-semibold leading-[1.06] tracking-tight sm:text-5xl lg:text-6xl">
          {title}
        </h1>
        <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-bone-2 sm:text-lg">{copy}</p>
        {actions && <div className="mt-8 flex flex-wrap gap-3">{actions}</div>}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------- */
/* Steps                                                                  */
/* ---------------------------------------------------------------------- */

export type Step = {
  number: string;
  icon: LucideIcon;
  label?: string | undefined;
  title: string;
  text: string;
};

/** Numbered icons on one line: down the left side on phones, across each row on wide screens. */
export function StepPath({ steps, columns }: { steps: readonly Step[]; columns: 3 | 4 }) {
  return (
    <ol
      className={`mt-12 grid overflow-x-clip sm:grid-cols-2 sm:gap-x-5 sm:gap-y-10 lg:gap-x-6 ${columns === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}
    >
      {steps.map(({ number, icon: Icon, label, title, text }, index) => (
        <li
          key={number}
          className="relative grid grid-cols-[56px_minmax(0,1fr)] gap-x-4 pb-5 last:pb-0 sm:flex sm:flex-col sm:pb-0"
        >
          {index < steps.length - 1 && (
            <span
              data-step-line
              aria-hidden
              className="absolute bottom-0 left-7 top-14 w-px bg-cobalt/45 sm:-right-5 sm:bottom-auto sm:left-14 sm:top-7 sm:h-px sm:w-auto lg:-right-6"
            />
          )}
          <span
            data-step-dot
            aria-hidden
            className="relative grid size-14 place-items-center rounded-full border border-cobalt/45 bg-[#0c1626] text-cobalt"
          >
            <Icon size={22} strokeWidth={1.75} />
            <span className="absolute -right-1.5 -top-1.5 rounded-full bg-cobalt px-1.5 font-mono text-xs font-medium leading-5 text-ink">
              {number}
            </span>
          </span>
          <div data-card="step" className="glass-panel flex-1 p-6 sm:mt-5">
            <h3 className="text-xl font-semibold leading-snug">
              {label && (
                <span className="mb-1 block font-mono text-[13px] font-normal uppercase leading-5 tracking-[0.14em] text-cobalt">
                  <span className="sr-only">{number} </span>
                  {label}
                </span>
              )}
              {title}
            </h3>
            <p className="mt-2 leading-relaxed text-bone-2">{text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ---------------------------------------------------------------------- */
/* Projects                                                               */
/* ---------------------------------------------------------------------- */

const projectIcons: Record<string, LucideIcon> = {
  "meridian-roast": Coffee,
  "kolam-dining-room": Utensils,
  "prime-detailing": CarFront,
  "willowfield-cricket-academy": Trophy,
  "turfline-sports-arena": CalendarCheck,
  "titan-fitness-gym": Dumbbell,
  "motocycle-showroom": Bike,
  "aureon-buildworks": HardHat,
  "marvel-showroom": Car,
  "the-cut-groom": Scissors,
  "suvarna-tailors-boutique": Shirt,
  "careplus-family-clinic": Stethoscope,
  "ember-spice-restaurant-ecommerce": ShoppingCart,
  "lumora-studios": Camera,
  "namma-grand-mandapam": Gem,
};

export const projectIcon = (slug: string): LucideIcon => projectIcons[slug] ?? Trophy;

export const Chips = ({ items }: { items: readonly string[] }) => (
  <ul className="flex flex-wrap gap-2">
    {items.map((item) => (
      <li
        key={item}
        className="rounded-[8px] border border-border px-2.5 py-1 text-[13px] leading-5 text-bone-2"
      >
        {item}
      </li>
    ))}
  </ul>
);

/** Picture, name, description and features of a project. `children` adds the card's buttons. */
export function ProjectCard({ project, children }: { project: Project; children?: ReactNode }) {
  const Icon = projectIcon(project.slug);
  return (
    <article
      data-project-card
      className="glass-panel glow-card group relative flex h-full flex-col overflow-hidden"
    >
      <img
        src={project.cover}
        alt={`${project.name} website, first screen`}
        {...COVER}
        loading="lazy"
        decoding="async"
        className="aspect-video w-full border-b border-border object-cover"
      />
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-start gap-3">
          <Icon size={20} strokeWidth={1.75} aria-hidden className="mt-1 shrink-0 text-cobalt" />
          <h3 className="text-lg font-semibold leading-7">
            <Link
              to="/projects/$slug"
              params={{ slug: project.slug }}
              className="outline-none transition-colors after:absolute after:inset-0 after:rounded-card after:content-[''] focus-visible:after:outline-2 focus-visible:after:outline-cobalt group-hover:text-cobalt"
            >
              {project.name}
            </Link>
          </h3>
        </div>
        <p className="mt-2 text-[15px] leading-relaxed text-bone-2">{project.description}</p>
        <div className="mt-auto pt-5">
          <Chips items={project.features} />
        </div>
        {children && (
          <div className="relative z-10 mt-5 grid grid-cols-2 gap-3 border-t border-border pt-5">
            {children}
          </div>
        )}
      </div>
    </article>
  );
}

/* ---------------------------------------------------------------------- */
/* Team                                                                   */
/* ---------------------------------------------------------------------- */

/** Photo, name, role, text and links share the same lines in both cards. */
export function TeamCard({ member, children }: { member: Member; children?: ReactNode }) {
  const square =
    "focus-ring grid size-11 place-items-center rounded-full border border-border-strong text-bone transition-colors hover:border-cobalt/60 hover:text-cobalt";
  return (
    <article
      data-team-card
      className={`glass-panel grid grid-rows-subgrid gap-0 overflow-hidden ${children ? "row-span-6" : "row-span-5"}`}
    >
      <img
        src={member.photo}
        alt={`${member.name} — Greybox`}
        width={720}
        height={900}
        loading="lazy"
        decoding="async"
        className="aspect-[4/5] w-full border-b border-border object-cover object-top"
      />
      <h3 className="px-4 pt-5 text-[15px] font-semibold leading-tight sm:px-6 sm:pt-6 sm:text-xl">
        {member.name}
      </h3>
      <p className="px-4 pt-2 text-[13px] leading-5 text-cobalt sm:px-6 sm:text-sm">
        {member.role}
      </p>
      <p className="px-4 pt-3 text-[15px] leading-relaxed text-bone-2 sm:px-6">{member.bio}</p>
      {children && <div className="px-4 pt-4 sm:px-6">{children}</div>}
      <div className="flex flex-wrap gap-3 p-4 sm:p-6 sm:pt-5">
        <a
          href={member.linkedin}
          target="_blank"
          rel="noreferrer"
          aria-label={`${member.name} on LinkedIn`}
          className={square}
        >
          <Linkedin size={18} strokeWidth={1.75} aria-hidden />
        </a>
        <a
          href={member.github}
          target="_blank"
          rel="noreferrer"
          aria-label={`${member.name} on GitHub`}
          className={square}
        >
          <Github size={18} strokeWidth={1.75} aria-hidden />
        </a>
      </div>
    </article>
  );
}

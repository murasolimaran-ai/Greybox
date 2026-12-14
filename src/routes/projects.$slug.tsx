import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Check, Mail } from "lucide-react";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { CurveTop } from "@/components/curves";
import {
  Chips,
  Eyebrow,
  primaryButton,
  PrimaryLink,
  projectIcon,
  secondaryButton,
} from "@/components/site-content";
import { SiteLayout } from "@/components/site-layout";
import { CONTACT } from "@/lib/contact";
import { getProject, projects, SCREEN } from "@/lib/projects";
import { breadcrumbSchema, seoHead } from "@/lib/seo";

export const Route = createFileRoute("/projects/$slug")({
  loader: ({ params }) => {
    const project = getProject(params.slug);
    if (!project) throw notFound();
    return { project };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { project } = loaderData;
    const cleanName = project.name.replace(/[^\p{L}\p{N}\s/&.-]/gu, "").trim();
    const path = `/projects/${project.slug}`;
    return seoHead({
      title: `${cleanName} Website Sample Project | Greybox`,
      description: project.description,
      path,
      jsonLd: [
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Work", path: "/work" },
          { name: cleanName, path },
        ]),
      ],
    });
  },
  component: ProjectDetail,
});

function ProjectDetail() {
  const { project } = Route.useLoaderData();
  const nextProject =
    projects[(projects.findIndex((item) => item.slug === project.slug) + 1) % projects.length] ??
    project;
  const Icon = projectIcon(project.slug);
  const [first, ...more] = project.image;

  return (
    <SiteLayout>
      <section className="page pb-12 pt-6 sm:pb-16">
        <Breadcrumbs
          items={[{ name: "Home", to: "/" }, { name: "Work", to: "/work" }, { name: project.name }]}
        />
        <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:items-end lg:gap-16">
          <div>
            <p className="flex items-center gap-3 text-[15px] text-cobalt">
              <Icon size={20} strokeWidth={1.75} aria-hidden />
              {project.categories.join(" · ")}
              <span className="text-muted">Case study {project.number}</span>
            </p>
            <h1 className="mt-4 text-balance text-[40px] font-semibold leading-[1.05] tracking-tight sm:text-6xl">
              {project.name}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-bone-2">
              {project.description}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={project.href} target="_blank" rel="noreferrer" className={primaryButton}>
                View live site <ArrowUpRight size={18} strokeWidth={1.75} aria-hidden />
              </a>
              <Link to="/work" className={secondaryButton}>
                Back to work
              </Link>
            </div>
          </div>
          <div className="glass-panel p-6">
            <h2 className="text-sm text-muted">Role</h2>
            <p className="mt-1 leading-relaxed">{project.role}</p>
            <h2 className="mb-2 mt-6 text-sm text-muted">Tools</h2>
            <Chips items={project.tools} />
          </div>
        </div>
        {first && (
          <img
            src={first}
            alt={`${project.name} interface showcase`}
            {...SCREEN}
            fetchPriority="high"
            className="mt-12 h-auto w-full rounded-card border border-border"
          />
        )}
      </section>

      <section className="border-t border-border bg-section">
        <div className="page grid gap-10 py-16 sm:py-20 lg:grid-cols-[1fr_2fr] lg:gap-16 lg:py-24">
          <div>
            <Eyebrow>Overview</Eyebrow>
            <h2 className="mt-3 text-balance text-[32px] font-semibold leading-[1.15] tracking-tight sm:text-[40px]">
              Built to remove friction from the everyday.
            </h2>
          </div>
          <div>
            <p className="text-lg leading-relaxed text-bone">{project.overview}</p>
            <div className="mt-8 grid gap-8 border-t border-border pt-8 sm:grid-cols-2">
              <DetailBlock label="Design goal" text={project.goal} />
              <DetailBlock
                label="Development notes"
                text="Responsive states, accessible focus treatment, and a component language that keeps the product coherent as it grows."
              />
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-border">
        <div className="page py-16 sm:py-20 lg:py-24">
          <h2 className="text-[32px] font-semibold leading-[1.15] tracking-tight sm:text-[40px]">
            Key features
          </h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {project.features.map((feature) => (
              <li key={feature} className="glass-panel flex items-center gap-3 p-5 font-medium">
                <Check size={20} strokeWidth={1.75} aria-hidden className="shrink-0 text-cobalt" />
                {feature}
              </li>
            ))}
          </ul>
          <div className="mt-6 grid gap-5 lg:grid-cols-3 lg:gap-6">
            {(
              [
                ["Challenge", project.challenge],
                ["Solution", project.solution],
                ["Result", project.result],
              ] as const
            ).map(([label, text]) => (
              <div key={label} className="glass-panel p-6">
                <h3 className="text-xl font-semibold text-cobalt">{label}</h3>
                <p className="mt-3 text-[17px] leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {more.length > 0 && (
        <section className="relative bg-section">
          <CurveTop />
          <div className="page py-16 sm:py-20 lg:py-24">
            <h2 className="text-[32px] font-semibold leading-[1.15] tracking-tight sm:text-[40px]">
              More screens
            </h2>
            <div className="mt-8 grid gap-5 md:grid-cols-2 lg:gap-6">
              {more.map((image, index) => (
                <img
                  key={image}
                  src={image}
                  alt={`${project.name} website, screen ${index + 2}`}
                  {...SCREEN}
                  loading="lazy"
                  decoding="async"
                  className={`h-auto w-full rounded-card border border-border ${more.length % 2 === 1 && index === 0 ? "md:col-span-2" : ""}`}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="border-t border-border">
        <div className="page flex flex-wrap items-center justify-between gap-x-12 gap-y-8 pb-20 pt-12 sm:pb-28 sm:pt-16 lg:pb-36">
          <Link
            to="/projects/$slug"
            params={{ slug: nextProject.slug }}
            className="focus-ring group rounded"
          >
            <span className="block text-sm text-muted">Next project</span>
            <span className="mt-1 inline-flex items-center gap-2 text-2xl font-semibold tracking-tight transition-colors group-hover:text-cobalt">
              {nextProject.name} <ArrowRight size={22} strokeWidth={1.75} aria-hidden />
            </span>
          </Link>
          <div className="flex flex-wrap gap-3">
            <PrimaryLink to="/contact">Discuss a project</PrimaryLink>
            <a href={`mailto:${CONTACT.email}`} className={secondaryButton}>
              <Mail size={18} strokeWidth={1.75} aria-hidden /> Email Greybox
            </a>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}

function DetailBlock({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <h3 className="font-semibold text-cobalt">{label}</h3>
      <p className="mt-2 leading-relaxed text-bone-2">{text}</p>
    </div>
  );
}

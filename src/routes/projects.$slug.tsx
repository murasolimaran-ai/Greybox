import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, Check, Github, Mail } from "lucide-react";

import { getProject, projects } from "@/lib/projects";
import { CONTACT } from "@/lib/contact";
import { SITE_URL } from "@/lib/seo";

export const Route = createFileRoute("/projects/$slug")({
  loader: ({ params }) => {
    const project = getProject(params.slug);
    if (!project) throw new Error("Project not found");
    return { project };
  },
  head: ({ loaderData }) => {
    const projectUrl = loaderData?.project
      ? `${SITE_URL}/projects/${loaderData.project.slug}`
      : SITE_URL;
    return {
      meta: [
        { title: `${loaderData?.project.name ?? "Project"} — Greybox` },
        {
          name: "description",
          content: loaderData?.project.description ?? "A Greybox product engineering case study.",
        },
        { name: "robots", content: "index,follow" },
        { property: "og:title", content: `${loaderData?.project.name ?? "Project"} — Greybox` },
        {
          property: "og:description",
          content: loaderData?.project.description ?? "A Greybox product engineering case study.",
        },
        { property: "og:type", content: "article" },
        { property: "og:url", content: projectUrl },
        { property: "og:site_name", content: "Greybox" },
        { property: "og:image", content: `${SITE_URL}/greybox-logo.png` },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: `${loaderData?.project.name ?? "Project"} — Greybox` },
        {
          name: "twitter:description",
          content: loaderData?.project.description ?? "A Greybox product engineering case study.",
        },
        { name: "twitter:image", content: `${SITE_URL}/greybox-logo.png` },
      ],
      links: [{ rel: "canonical", href: projectUrl }],
    };
  },
  component: ProjectDetail,
});

function ProjectDetail() {
  const { project } = Route.useLoaderData();
  const nextProject =
    projects[(projects.findIndex((item) => item.slug === project.slug) + 1) % projects.length] ??
    project;
  return (
    <div className="min-h-screen bg-ink text-bone">
      <nav className="border-b border-bone/10">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2 text-sm text-bone-2 transition hover:text-cobalt"
          >
            <ArrowLeft size={16} /> Back to work
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-bone-2">
            Case study {project.number}
          </span>
        </div>
      </nav>
      <main>
        <section className="mx-auto grid max-w-[1200px] gap-12 px-4 pb-24 pt-20 sm:px-6 lg:grid-cols-12 lg:px-8 lg:items-end lg:pt-28">
          <div className="lg:col-span-7">
            <div className="font-mono text-[11px] uppercase tracking-[0.28em] text-cobalt">
              {project.category}
            </div>
            <h1 className="mt-5 text-6xl font-semibold leading-[0.95] tracking-tight lg:text-8xl">
              {project.name}
            </h1>
            <p className="mt-8 max-w-[44ch] text-xl leading-relaxed text-bone-2">
              {project.description}
            </p>
          </div>
          <div className="lg:col-span-5 lg:pb-2">
            <div className="glass-panel rounded-xl p-6">
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-bone-2">
                Role
              </div>
              <p className="mt-3 leading-relaxed">{project.role}</p>
              <div className="mt-8 font-mono text-[10px] uppercase tracking-[0.2em] text-bone-2">
                Tools
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {project.tools.map((tool: string) => (
                  <span
                    key={tool}
                    className="rounded-xl border border-bone/10 px-3 py-1.5 font-mono text-xs"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>
        {project.image[0] && (
          <section className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <img
              src={project.image[0]}
              alt={`${project.name} interface showcase`}
              width={1024}
              height={768}
              className="h-auto w-full rounded-xl border border-bone/10 object-contain"
            />
          </section>
        )}
        <section className="mx-auto grid max-w-[1200px] gap-12 px-4 py-24 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-4">
            <Label text="Overview" />
            <h2 className="mt-4 text-4xl font-semibold tracking-tight">
              Built to remove friction from the everyday.
            </h2>
          </div>
          <div className="space-y-10 text-lg leading-relaxed text-bone-2 lg:col-span-8">
            <p>{project.overview}</p>
            <div className="grid gap-6 border-t border-bone/10 pt-8 sm:grid-cols-2">
              <DetailBlock label="Design goal" text={project.goal} />
              <DetailBlock
                label="Development notes"
                text="Responsive states, accessible focus treatment, and a component language that keeps the product coherent as it grows."
              />
            </div>
          </div>
        </section>
        <section className="bg-ink">
          <div className="mx-auto max-w-[1200px] px-4 py-24 sm:px-6 lg:px-8">
            <Label text="Key features" />
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {project.features.map((feature: string) => (
                <div key={feature} className="glass-panel rounded-xl p-6">
                  <Check size={18} className="text-cobalt" />
                  <p className="mt-6 font-medium">{feature}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="mx-auto grid max-w-[1200px] gap-12 px-4 py-24 sm:px-6 lg:grid-cols-2 lg:px-8">
          <DetailBlock label="Challenge" text={project.challenge} large />
          <DetailBlock label="Solution" text={project.solution} large />
        </section>
        <section className="border-t border-bone/10">
          <div className="mx-auto max-w-[1200px] px-4 py-24 sm:px-6 lg:px-8">
            <Label text="Result" />
            <p className="mt-6 max-w-3xl text-4xl font-semibold leading-tight tracking-tight lg:text-6xl">
              {project.result}
            </p>
            <div className="mt-12 flex flex-wrap gap-4">
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-bone/15 px-5 transition hover:border-cobalt/60 hover:text-cobalt"
              >
                <Github size={16} /> View code <ArrowUpRight size={15} />
              </a>
              <a
                href={`mailto:${CONTACT.email}`}
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-cobalt px-5 font-medium text-ink transition hover:bg-bone"
              >
                <Mail size={16} /> Discuss a project
              </a>
            </div>
          </div>
        </section>
        <section className="border-t border-bone/10">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-6 px-4 py-10 sm:px-6 lg:px-8">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-bone-2">
              Next project
            </span>
            <Link
              to="/projects/$slug"
              params={{ slug: nextProject.slug }}
              className="inline-flex items-center gap-2 text-lg font-medium transition hover:text-cobalt"
            >
              {nextProject.name} <ArrowUpRight size={18} />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

function Label({ text }: { text: string }) {
  return (
    <div className="font-mono text-[11px] uppercase tracking-[0.28em] text-cobalt">{text}</div>
  );
}
function DetailBlock({
  label,
  text,
  large = false,
}: {
  label: string;
  text: string;
  large?: boolean;
}) {
  return (
    <div>
      <Label text={label} />
      <p
        className={`mt-4 leading-relaxed text-bone-2 ${large ? "text-2xl lg:text-4xl" : "text-base"}`}
      >
        {text}
      </p>
    </div>
  );
}

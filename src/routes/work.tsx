import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  Chips,
  PageHero,
  primaryButton,
  PrimaryLink,
  ProjectCard,
  secondaryButton,
} from "@/components/site-content";
import { SiteLayout } from "@/components/site-layout";
import { projects, SCREEN, type Project } from "@/lib/projects";
import { breadcrumbSchema, seoHead } from "@/lib/seo";

const categories = [
  "All",
  "Business",
  "Food",
  "Sports",
  "Automotive",
  "Booking",
  "E-commerce",
] as const;

type Category = (typeof categories)[number];

export const Route = createFileRoute("/work")({
  head: () =>
    seoHead({
      title: "Website Design Portfolio | Greybox Chennai",
      description:
        "Explore sample websites by Greybox, a Chennai web design studio: business sites, booking systems, food, sports, e-commerce and automotive concepts.",
      path: "/work",
      jsonLd: [
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Work", path: "/work" },
        ]),
      ],
    }),

  component: WorkPage,
});

function WorkPage() {
  const [filter, setFilter] = useState<Category>("All");
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const filtered = useMemo(() => {
    if (filter === "All") return projects;

    return projects.filter((project) =>
      project.categories.some((category) => category.toLowerCase() === filter.toLowerCase()),
    );
  }, [filter]);

  return (
    <SiteLayout>
      <PageHero
        eyebrow="WORK"
        title="Selected digital experiences."
        copy="A collection of websites and digital experiences built for different businesses, goals, and audiences."
        actions={<PrimaryLink to="/contact">Start a project</PrimaryLink>}
      />

      <section className="page pb-20 pt-12 sm:pb-28 sm:pt-14 lg:pb-36" aria-label="Projects">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter work by category">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={filter === category}
              onClick={() => setFilter(category)}
              className="focus-ring min-h-11 rounded-full border border-border-strong px-5 text-[15px] text-bone-2 transition-[color,background-color,border-color,box-shadow] duration-200 hover:border-cobalt/60 hover:text-cobalt aria-pressed:border-cobalt aria-pressed:bg-cobalt aria-pressed:font-medium aria-pressed:text-ink"
            >
              {category}
            </button>
          ))}
        </div>
        <p role="status" className="sr-only">
          {filtered.length} projects shown
        </p>

        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {filtered.map((project) => (
            <ProjectCard key={project.slug} project={project}>
              <button
                type="button"
                onClick={() => setSelectedProject(project)}
                aria-label={`Project details: ${project.name}`}
                className="focus-ring inline-flex min-h-11 items-center justify-center rounded-full border border-border-strong px-2 text-sm font-medium transition-[color,background-color,border-color,box-shadow] duration-200 hover:border-cobalt/60 hover:text-cobalt"
              >
                Project details
              </button>
              <a
                href={project.href}
                target="_blank"
                rel="noreferrer"
                aria-label={`View live site: ${project.name}`}
                className="focus-ring inline-flex min-h-11 items-center justify-center gap-1 rounded-full bg-cobalt px-2 text-sm font-medium text-ink transition-[color,background-color,border-color,box-shadow] duration-200 hover:bg-accent-hover hover:shadow-[0_8px_26px_-8px_rgb(61_139_255/65%)]"
              >
                View live site <ArrowUpRight size={16} strokeWidth={1.75} aria-hidden />
              </a>
            </ProjectCard>
          ))}
        </div>
      </section>

      {selectedProject && (
        <ProjectDetails project={selectedProject} onClose={() => setSelectedProject(null)} />
      )}
    </SiteLayout>
  );
}

/** The details window. A native dialog keeps the keyboard focus inside and closes on Escape. */
function ProjectDetails({ project, onClose }: { project: Project; onClose: () => void }) {
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDialogElement>(null);
  const images = project.image;
  const move = (step: number) =>
    setActive((current) => (current + step + images.length) % images.length);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  const arrow =
    "focus-ring absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-border-strong bg-ink/80 text-bone transition-colors hover:border-cobalt hover:text-cobalt";

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) ref.current.close();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") move(1);
        if (event.key === "ArrowLeft") move(-1);
      }}
      aria-labelledby="project-modal-title"
      className="glass-panel m-auto max-h-[92dvh] w-[calc(100%-24px)] max-w-[1040px] overflow-hidden text-bone backdrop:bg-ink/80 backdrop:backdrop-blur-sm"
    >
      <div className="flex max-h-[92dvh] flex-col">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border pl-5 pr-3 sm:pl-8 sm:pr-5">
          <p className="font-medium">Project details</p>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Close project details"
            className="focus-ring grid size-11 place-items-center rounded-full text-bone-2 transition-colors hover:text-cobalt"
          >
            <X size={20} strokeWidth={1.75} aria-hidden />
          </button>
        </div>

        <div className="grid min-h-0 gap-8 overflow-y-auto overscroll-contain p-5 sm:p-8 lg:grid-cols-[1.2fr_1fr]">
          <div className="min-w-0">
            <div className="relative overflow-hidden rounded-lg border border-border bg-ink">
              <img
                src={images[active]}
                alt={`${project.name} interface view ${active + 1} of ${images.length}`}
                {...SCREEN}
                className="h-auto w-full"
              />
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous project image"
                    onClick={() => move(-1)}
                    className={`${arrow} left-3`}
                  >
                    <ChevronLeft size={20} strokeWidth={1.75} aria-hidden />
                  </button>
                  <button
                    type="button"
                    aria-label="Next project image"
                    onClick={() => move(1)}
                    className={`${arrow} right-3`}
                  >
                    <ChevronRight size={20} strokeWidth={1.75} aria-hidden />
                  </button>
                </>
              )}
            </div>
            {images.length > 1 && (
              <div className="mt-3 grid grid-cols-5 gap-2 sm:gap-3">
                {images.map((image, index) => (
                  <button
                    key={image}
                    type="button"
                    onClick={() => setActive(index)}
                    aria-label={`View image ${index + 1}`}
                    aria-pressed={active === index}
                    className="focus-ring overflow-hidden rounded-md border border-border transition-colors hover:border-border-strong aria-pressed:border-cobalt"
                  >
                    <img
                      src={image}
                      alt=""
                      {...SCREEN}
                      className="h-auto min-h-11 w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="min-w-0">
            <p className="text-sm text-cobalt">{project.categories.join(" · ")}</p>
            <h2
              id="project-modal-title"
              className="mt-1 text-[28px] font-semibold leading-tight tracking-tight"
            >
              {project.name}
            </h2>
            <p className="mt-3 leading-relaxed text-bone-2">{project.description}</p>
            {(
              [
                ["Problem", project.challenge],
                ["Solution", project.solution],
                ["Intended outcome", project.result],
              ] as const
            ).map(([label, text]) => (
              <div key={label} className="mt-5">
                <h3 className="font-medium">{label}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-bone-2">{text}</p>
              </div>
            ))}
            <h3 className="mb-2 mt-5 font-medium">Features</h3>
            <Chips items={project.features} />
            <div className="mt-7 flex flex-wrap gap-3">
              <a href={project.href} target="_blank" rel="noreferrer" className={primaryButton}>
                Open project <ArrowUpRight size={18} strokeWidth={1.75} aria-hidden />
              </a>
              <Link
                to="/projects/$slug"
                params={{ slug: project.slug }}
                className={secondaryButton}
              >
                Full page
              </Link>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}

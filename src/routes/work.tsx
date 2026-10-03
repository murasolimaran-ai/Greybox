import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, ChevronLeft, ChevronRight, Link2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { SiteLayout } from "@/components/site-layout";
import { PageHero, PrimaryLink } from "@/components/site-content";
import { projects, type Project } from "@/lib/projects";
import { SITE_URL } from "@/lib/seo";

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
  head: () => ({
    meta: [
      {
        title: "Greybox — Web Design & Development Portfolio",
      },
      {
        name: "description",
        content:
          "Explore Greybox web design and development work, including business sites, booking experiences, sports, food, e-commerce, and automotive concepts.",
      },
      {
        property: "og:title",
        content: "Greybox — Web Design & Development Portfolio",
      },
      {
        property: "og:description",
        content: "Explore Greybox web design and development work.",
      },
      {
        name: "twitter:card",
        content: "summary_large_image",
      },
    ],
    links: [
      {
        rel: "canonical",
        href: `${SITE_URL}/work`,
      },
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

      <section className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 lg:px-8">
        {/* FILTERS */}
        <div className="flex flex-wrap gap-2" aria-label="Filter work by category">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={filter === category}
              onClick={() => setFilter(category)}
              className={`min-h-11 rounded-xl border px-4 text-sm transition ${
                filter === category
                  ? "border-cobalt bg-cobalt text-ink"
                  : "border-bone/15 text-bone-2 hover:border-cobalt hover:text-cobalt"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* PROJECT GRID */}
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => (
            <ProjectPreviewCard
              key={project.slug}
              project={project}
              onOpen={() => setSelectedProject(project)}
            />
          ))}
        </div>
      </section>

      {/* PROJECT DETAILS MODAL */}
      {selectedProject && (
        <ProjectDetailsModal project={selectedProject} onClose={() => setSelectedProject(null)} />
      )}
    </SiteLayout>
  );
}

/* =========================================================
   PROJECT CARD
========================================================= */

function ProjectPreviewCard({ project, onOpen }: { project: Project; onOpen: () => void }) {
  const [activeImage, setActiveImage] = useState(0);

  const images = project.image;

  useEffect(() => {
    setActiveImage(0);

    if (images.length <= 1) return;

    const interval = window.setInterval(() => {
      setActiveImage((current) => (current + 1) % images.length);
    }, 2000);

    return () => window.clearInterval(interval);
  }, [project.slug, images.length]);

  return (
    <article
      className="
        group
        flex
        h-full
        cursor-pointer
        flex-col
        overflow-hidden
        rounded-xl
        border
        border-bone/10
        bg-ink-2
        p-4
        transition
        duration-300
        hover:-translate-y-1
        hover:border-cobalt/40
      "
    >
      {/* IMAGE */}
      <div className="relative aspect-video overflow-hidden rounded-xl bg-ink-2">
        {images.map((image, index) => (
          <img
            key={`${project.slug}-${image}`}
            src={image}
            alt={`${project.name} preview ${index + 1}`}
            width={1024}
            height={768}
            loading="lazy"
            decoding="async"
            className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-300 ${
              index === activeImage ? "opacity-100" : "opacity-0"
            }`}
          />
        ))}

        {/* NUMBER */}
        <span className="absolute left-3 top-3 rounded-full border border-bone/10 bg-ink/80 px-3 py-1 font-mono text-[10px] text-bone-2 backdrop-blur-md">
          {project.number} / {String(projects.length).padStart(2, "0")}
        </span>

        {/* IMAGE INDICATORS */}
        {images.length > 1 && (
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
            {images.map((image, index) => (
              <span
                key={image}
                className={`size-1.5 rounded-full border border-bone transition ${
                  index === activeImage ? "bg-bone" : "bg-transparent"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* CONTENT */}
      <div className="flex flex-1 flex-col pt-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-cobalt">
              {project.category}
            </p>

            <h3 className="mt-2 text-lg font-semibold tracking-tight">{project.name}</h3>

            <p className="mt-2 text-sm leading-relaxed text-bone-2">{project.description}</p>
          </div>

          <ArrowUpRight
            size={25}
            className="
              shrink-0
              text-bone-2
              transition
              duration-300
              group-hover:-translate-y-1
              group-hover:translate-x-1
              group-hover:text-cobalt
            "
          />
        </div>

        {/* FEATURES */}
        <div className="mt-auto flex flex-wrap gap-1.5 pt-5">
          {project.features.map((feature) => (
            <span
              key={feature}
              className="
                rounded-xl
                border
                border-bone/10
                px-2.5
                py-1
                font-mono
                text-[10px]
                text-bone-2
              "
            >
              {feature}
            </span>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 border-t border-bone/10 pt-4">
          <button
            type="button"
            onClick={onOpen}
            className="inline-flex h-11 items-center justify-center rounded-xl border border-bone/10 px-3 text-xs font-medium text-bone-2 transition hover:border-cobalt hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
          >
            Project details
            <ArrowUpRight size={14} className="ml-1.5" />
          </button>

          <a
            href={project.href}
            target="_blank"
            rel="noreferrer"
            onClick={(event) => event.stopPropagation()}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-cobalt px-3 text-xs font-medium text-ink transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
          >
            View demo
            <ArrowUpRight size={14} className="ml-1.5" />
          </a>
        </div>
      </div>
    </article>
  );
}

/* =========================================================
   PROJECT DETAILS MODAL
========================================================= */

function ProjectDetailsModal({ project, onClose }: { project: Project; onClose: () => void }) {
  const [activeImage, setActiveImage] = useState(0);

  const images = project.image;

  /*
   * Optional extended project information.
   *
   * Your current Project type may not contain these fields,
   * so they are read safely through this extended object.
   */
  const extendedProject = project as Project & {
    problem?: string;
    solution?: string;
    outcome?: string;
    intendedOutcome?: string;
    technologies?: string[];
  };

  const problem =
    extendedProject.problem ??
    "The project needed a digital experience that clearly communicated its purpose, identity, and key user actions.";

  const solution =
    extendedProject.solution ??
    "Built a focused interface around the project's content, visual identity, responsive behaviour, and primary user journey.";

  const outcome =
    extendedProject.intendedOutcome ??
    extendedProject.outcome ??
    "A refined digital experience designed to make the brand clearer and help visitors move confidently toward the intended action.";

  const technologies = extendedProject.technologies ?? project.features;

  /* ---------------------------------------------------------
     BODY SCROLL LOCK
  --------------------------------------------------------- */

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  /* ---------------------------------------------------------
     KEYBOARD
  --------------------------------------------------------- */

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }

      if (event.key === "ArrowRight") {
        setActiveImage((current) => (current + 1) % images.length);
      }

      if (event.key === "ArrowLeft") {
        setActiveImage((current) => (current - 1 + images.length) % images.length);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [images.length, onClose]);

  const previousImage = () => {
    setActiveImage((current) => (current - 1 + images.length) % images.length);
  };

  const nextImage = () => {
    setActiveImage((current) => (current + 1) % images.length);
  };

  return (
    <div
      className="
        fixed
        inset-0
        z-[500]
        flex
        items-center
        justify-center
        bg-ink/80
        p-3
        backdrop-blur-md
        sm:p-6
      "
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
    >
      {/* BACKDROP */}
      <button
        type="button"
        aria-label="Close project details"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      {/* MODAL */}
      <div
        className="
          relative
          z-10
          flex
          max-h-[94vh]
          w-full
          max-w-[930px]
          flex-col
          overflow-hidden
          rounded-xl
          border
          border-bone/15
          bg-ink-3
          shadow-2xl
          shadow-black/60
          animate-[modalIn_220ms_ease-out]
        "
      >
        {/* MODAL HEADER */}
        <div
          className="
            flex
            h-14
            shrink-0
            items-center
            justify-between
            border-b
            border-bone/10
            px-5
            sm:px-6
          "
        >
          <div className="flex items-center gap-3">
            <span className="size-2 rounded-full bg-cobalt" />

            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-bone-2">
              Project details
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close project details"
            className="
              grid
              size-11
              place-items-center
              rounded-lg
              text-bone-2
              transition
              hover:bg-ink-2
              hover:text-bone
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-cobalt
            "
          >
            <X size={19} />
          </button>
        </div>

        {/* MODAL CONTENT */}
        <div
          className="
            min-h-0
            overflow-y-auto
            overscroll-contain
          "
        >
          <div
            className="
              grid
              gap-7
              p-4
              sm:p-6
              lg:grid-cols-[1.15fr_0.85fr]
              lg:gap-8
              lg:p-6
            "
          >
            {/* LEFT — PROJECT VISUAL */}
            <div className="min-w-0">
              {/* MAIN IMAGE */}
              <div
                className="
                  group
                  relative
                  aspect-[16/9]
                  overflow-hidden
                  rounded-xl
                  border
                  border-bone/10
                  bg-ink-2
                "
              >
                {images.map((image, index) => (
                  <img
                    key={`${project.slug}-modal-${image}`}
                    src={image}
                    alt={`${project.name} interface view ${index + 1}`}
                    width={1280}
                    height={720}
                    className={`
                      absolute
                      inset-0
                      h-full
                      w-full
                      object-contain
                      transition-opacity
                      duration-300
                      ${index === activeImage ? "opacity-100" : "opacity-0"}
                    `}
                  />
                ))}

                {/* LEFT ARROW */}
                {images.length > 1 && (
                  <button
                    type="button"
                    aria-label="Previous project image"
                    onClick={previousImage}
                    className="
                      absolute
                      left-3
                      top-1/2
                      grid
                      size-11
                      -translate-y-1/2
                      place-items-center
                      rounded-full
                      border
                      border-bone/20
                      bg-ink/70
                      text-bone
                      opacity-0
                      backdrop-blur-md
                      transition
                      group-hover:opacity-100
                      hover:bg-ink
                      focus:opacity-100
                    "
                  >
                    <ChevronLeft size={18} />
                  </button>
                )}

                {/* RIGHT ARROW */}
                {images.length > 1 && (
                  <button
                    type="button"
                    aria-label="Next project image"
                    onClick={nextImage}
                    className="
                      absolute
                      right-3
                      top-1/2
                      grid
                      size-11
                      -translate-y-1/2
                      place-items-center
                      rounded-full
                      border
                      border-bone/20
                      bg-ink/70
                      text-bone
                      opacity-0
                      backdrop-blur-md
                      transition
                      group-hover:opacity-100
                      hover:bg-ink
                      focus:opacity-100
                    "
                  >
                    <ChevronRight size={18} />
                  </button>
                )}

                {/* IMAGE COUNT */}
                <div
                  className="
                    absolute
                    bottom-4
                    left-4
                    rounded-md
                    bg-ink/80
                    px-2.5
                    py-1
                    font-mono
                    text-[10px]
                    text-bone
                    backdrop-blur-md
                  "
                >
                  {String(activeImage + 1).padStart(2, "0")} /{" "}
                  {String(images.length).padStart(2, "0")}
                </div>
              </div>

              {/* THUMBNAILS */}
              {images.length > 1 && (
                <div className="mt-3 grid grid-cols-4 gap-3">
                  {images.map((image, index) => (
                    <button
                      key={`${project.slug}-thumbnail-${image}`}
                      type="button"
                      onClick={() => setActiveImage(index)}
                      aria-label={`View image ${index + 1}`}
                      aria-pressed={activeImage === index}
                      className={`
                        relative
                        aspect-[4/2.8]
                        overflow-hidden
                        rounded-lg
                        border
                        transition
                        ${
                          activeImage === index
                            ? "border-cobalt ring-1 ring-cobalt"
                            : "border-bone/10 hover:border-bone/30"
                        }
                      `}
                    >
                      <img src={image} alt="" className="h-full w-full object-contain" />

                      {activeImage === index && <span className="absolute inset-0 bg-cobalt/10" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* RIGHT — PROJECT INFORMATION */}
            <div className="min-w-0">
              {/* EYEBROW */}
              <div className="font-mono text-[10px] font-medium uppercase tracking-[0.3em] text-cobalt">
                {project.category} website
              </div>

              {/* TITLE */}
              <h2
                id="project-modal-title"
                className="
                  mt-3
                  max-w-[18ch]
                  text-2xl
                  font-semibold
                  leading-[1.08]
                  tracking-tight
                  text-bone
                  sm:text-[27px]
                "
              >
                {project.name}
              </h2>

              {/* DESCRIPTION */}
              <p className="mt-5 text-sm leading-[1.65] text-bone-2">{project.description}</p>

              {/* PROBLEM */}
              <ProjectInfoBlock label="PROBLEM" text={problem} />

              {/* SOLUTION */}
              <ProjectInfoBlock label="SOLUTION" text={solution} />

              {/* INTENDED OUTCOME */}
              <ProjectInfoBlock label="INTENDED OUTCOME" text={outcome} />

              {/* TECHNOLOGIES */}
              <div className="mt-6">
                <div className="font-mono text-[10px] font-medium uppercase tracking-[0.3em] text-cobalt">
                  TECHNOLOGIES
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {technologies.map((technology) => (
                    <span
                      key={technology}
                      className="
                        rounded-full
                        border
                        border-bone/10
                        bg-ink-2/50
                        px-3
                        py-1.5
                        text-xs
                        text-bone-2
                      "
                    >
                      {technology}
                    </span>
                  ))}
                </div>
              </div>

              {/* OPEN PROJECT */}
              <a
                href={project.href}
                target="_blank"
                rel="noreferrer"
                className="
                  mt-7
                  inline-flex
                  h-11
                  w-full
                  items-center
                  justify-center
                  gap-2
                  rounded-xl
                  border
                  border-cobalt
                  bg-cobalt
                  px-5
                  text-sm
                  font-medium
                  text-ink
                  transition
                  hover:bg-bone
                  hover:text-ink
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-cobalt
                "
              >
                <Link2 size={16} />
                Open project
                <ArrowUpRight size={15} />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL ANIMATION */}
      <style>{`
        @keyframes modalIn {
          from {
            opacity: 0;
            transform: translateY(12px) scale(0.985);
          }

          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>
    </div>
  );
}

/* =========================================================
   INFO BLOCK
========================================================= */

function ProjectInfoBlock({ label, text }: { label: string; text: string }) {
  return (
    <div className="mt-6">
      <div className="font-mono text-[10px] font-medium uppercase tracking-[0.3em] text-cobalt">
        {label}
      </div>

      <p className="mt-2 text-[13px] leading-[1.6] text-bone-2">{text}</p>
    </div>
  );
}

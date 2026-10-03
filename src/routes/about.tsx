import { createFileRoute } from "@tanstack/react-router";
import { Github, Linkedin, Mail, MessageCircle } from "lucide-react";

import { PageHero, PrimaryLink } from "@/components/site-content";
import { SiteLayout } from "@/components/site-layout";
import murasolimaranPhoto from "@/assets/about_photo/murasolimaran.png";
import rokithPhoto from "@/assets/about_photo/rokith.jpg";
import { CONTACT } from "@/lib/contact";
import { SITE_URL } from "@/lib/seo";

const team = [
  {
    name: "Rokith M",
    role: "Co-founder · Web Developer",
    bio: "Focuses on building high-quality, scalable web applications and clean user experiences.",
    skills: ["React", "TypeScript", "Tailwind CSS", "Node.js"],
    photo: rokithPhoto,
    github: "https://github.com/rokith-m",
    linkedin: "https://linkedin.com/in/rokith-m",
    whatsapp: "+919940694563",
  },
  {
    name: "Murasolimaran E",
    role: "Co-founder · UI/UX & Frontend",
    bio: "Designs and develops modern, user-focused websites and interfaces.",
    skills: ["UI/UX", "Next.js", "Tailwind CSS", "Framer Motion"],
    photo: murasolimaranPhoto,
    github: "https://github.com/murasolimaran-e",
    linkedin: "https://linkedin.com/in/murasolimaran-e",
    whatsapp: "+919092733568",
  },
] as const;

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      {
        title: "About Greybox — Web Design & Development Studio in Chennai",
      },
      {
        name: "description",
        content:
          "Greybox is a web design and development studio based in Chennai, India, focused on thoughtful digital experiences for businesses and growing teams.",
      },
      {
        property: "og:title",
        content:
          "About Greybox — Web Design & Development Studio in Chennai",
      },
      {
        property: "og:description",
        content:
          "Meet the team behind Greybox, a web design and development studio in Chennai.",
      },
      {
        name: "twitter:card",
        content: "summary_large_image",
      },
    ],
    links: [
      {
        rel: "canonical",
        href: `${SITE_URL}/about`,
      },
    ],
  }),

  component: AboutPage,
});

function AboutPage() {
  return (
    <SiteLayout>
      <PageHero
        eyebrow="ABOUT"
        title="A small studio for thoughtful digital work."
        copy="Greybox is a web design and development studio based in Chennai, India. We work directly with businesses and growing teams to design and build websites and digital experiences."
        actions={
          <PrimaryLink to="/contact">Work with Greybox</PrimaryLink>
        }
      />

      <div className="border-b border-bone/10">
        {/* =====================================================
            TEAM
        ===================================================== */}

        <section className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          {/* SECTION INTRO */}

          <div className="mx-auto max-w-2xl text-center">
            <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-cobalt sm:text-[11px]">
              THE TEAM
            </div>

            <h2 className="mt-3 text-[clamp(1.8rem,7vw,2.5rem)] font-semibold leading-[1.08] tracking-tight text-bone sm:text-5xl">
              The people behind Greybox
              <span className="text-cobalt">.</span>
            </h2>

            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-bone-2 sm:mt-5 sm:text-base sm:leading-relaxed lg:text-lg">
              Two builders. One focus — helping businesses move forward.
            </p>
          </div>

          {/* TEAM GRID */}

          <div className="mt-8 grid min-w-0 gap-4 sm:mt-10 sm:gap-5 md:mt-12 md:grid-cols-2">
            {team.map((member) => (
              <TeamCard key={member.name} member={member} />
            ))}
          </div>

          {/* ===================================================
              INFO GRID
          =================================================== */}

          <div className="mt-8 grid min-w-0 gap-4 sm:mt-10 md:mt-12 md:grid-cols-3">
            <InfoCard label="FOCUS" title="What we build">
              Business websites, landing pages, web applications,
              redesigns, and custom digital experiences.
            </InfoCard>

            <InfoCard label="HOW WE WORK" title="Direct collaboration">
              We work directly with you from requirements and design
              through development, testing, and deployment.
            </InfoCard>

            <InfoCard label="LOCATION" title="Based in Chennai">
              Chennai, India. Working remotely with clients where
              the collaboration is a good fit.
            </InfoCard>
          </div>
        </section>
      </div>
    </SiteLayout>
  );
}

/* =========================================================
   TEAM CARD
========================================================= */

function TeamCard({
  member,
}: {
  member: (typeof team)[number];
}) {
  return (
    <article
      className="
        group
        flex
        h-full
        min-w-0
        flex-col
        overflow-hidden
        rounded-xl
        border
        border-bone/10
        bg-ink-2
        transition
        duration-300
        hover:-translate-y-1
        hover:border-cobalt/40
        lg:flex-row
      "
    >
      {/* =====================================================
          IMAGE
      ===================================================== */}

      <div
        className="
          w-full
          shrink-0
          px-5
          pt-5
          sm:px-6
          sm:pt-6
          lg:w-[42%]
          lg:p-7
        "
      >
        <div
          className="
            relative
            mx-auto
            aspect-[4/5]
            w-full
            max-w-[280px]
            overflow-hidden
            rounded-xl
            bg-ink-3
            lg:mx-0
            lg:max-w-none
          "
        >
          <img
            src={member.photo}
            alt={`${member.name} — ${member.role}`}
            width="1200"
            height="750"
            loading="lazy"
            decoding="async"
            className="
              block
              h-full
              w-full
              object-cover
              object-center
              transition-transform
              duration-500
              ease-out
              group-hover:scale-[1.025]
            "
          />

          {/* IMAGE OVERLAY */}

          <div className="pointer-events-none absolute inset-0 bg-black/20" />
        </div>
      </div>

      {/* =====================================================
          CONTENT
      ===================================================== */}

      <div className="flex min-w-0 flex-1 flex-col px-5 pb-5 pt-4 sm:px-6 sm:pb-6 sm:pt-5 lg:p-7">
        {/* NAME + ROLE */}

        <div className="min-w-0">
          <h2 className="text-lg font-semibold leading-tight tracking-tight text-bone sm:text-xl lg:text-2xl">
            {member.name}
          </h2>

          <p className="mt-1.5 break-words font-mono text-[8px] uppercase tracking-[0.16em] text-bone-2 sm:mt-2 sm:text-[9px] sm:tracking-[0.2em] lg:text-[10px] lg:tracking-[0.22em]">
            {member.role}
          </p>
        </div>

        {/* BIO */}

        <p className="mt-3 max-w-[48ch] text-[13px] leading-5 text-bone-2 sm:mt-4 sm:text-sm sm:leading-6 lg:mt-5">
          {member.bio}
        </p>

        {/* SKILLS */}

        <div className="mt-3 flex min-w-0 flex-wrap gap-1.5 sm:mt-4 sm:gap-2 lg:mt-5">
          {member.skills.map((skill) => (
            <span
              key={skill}
              className="
                rounded-lg
                border
                border-bone/10
                bg-ink/20
                px-2
                py-1
                text-[11px]
                leading-4
                text-bone-2
                sm:px-2.5
                sm:py-1.5
                sm:text-xs
              "
            >
              {skill}
            </span>
          ))}
        </div>

        {/* ===================================================
            ACTIONS
        =================================================== */}

        <div className="mt-auto pt-5 sm:pt-6 lg:pt-7">
          <div className="border-t border-bone/10 pt-3 sm:pt-4 lg:pt-5">
            {/* WHATSAPP */}

            <a
              href={`https://wa.me/${member.whatsapp}?text=${encodeURIComponent(
                "Hello Greybox, I'd like to start a project.",
              )}`}
              target="_blank"
              rel="noreferrer"
              className="
                inline-flex
                min-h-10
                w-full
                items-center
                justify-center
                gap-2
                rounded-lg
                bg-cobalt
                px-3
                py-2
                text-[13px]
                font-medium
                text-ink
                transition
                hover:brightness-110
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-cobalt
                sm:min-h-11
                sm:rounded-xl
                sm:px-4
                sm:py-2.5
                sm:text-sm
              "
            >
              <MessageCircle
                size={16}
                className="shrink-0 sm:size-[17px]"
              />

              <span>Chat on WhatsApp</span>
            </a>

            {/* SOCIAL */}

            <div className="mt-2 hidden grid-cols-3 gap-2">
              <SocialLink
                href={member.github}
                label={`${member.name} on GitHub`}
              >
                <Github size={17} />
              </SocialLink>

              <SocialLink
                href={member.linkedin}
                label={`${member.name} on LinkedIn`}
              >
                <Linkedin size={17} />
              </SocialLink>

              <a
                href={`mailto:${CONTACT.email}`}
                aria-label={`Email ${member.name}`}
                className="
                  grid
                  h-11
                  w-full
                  place-items-center
                  rounded-xl
                  border
                  border-bone/10
                  text-bone-2
                  transition
                  hover:border-cobalt
                  hover:text-cobalt
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-cobalt
                "
              >
                <Mail size={17} />
              </a>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

/* =========================================================
   INFO CARD
========================================================= */

function InfoCard({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <article
      className="
        flex
        min-h-0
        min-w-0
        flex-col
        rounded-xl
        border
        border-bone/10
        bg-ink-2
        p-5
        transition
        duration-300
        hover:border-cobalt/30
        sm:p-6
        md:min-h-[190px]
      "
    >
      <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-cobalt">
        {label}
      </div>

      <h3 className="mt-3 text-lg font-semibold leading-tight text-bone sm:mt-4">
        {title}
      </h3>

      <p className="mt-3 text-sm leading-6 text-bone-2">
        {children}
      </p>
    </article>
  );
}

/* =========================================================
   SOCIAL LINK
========================================================= */

function SocialLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  if (!href) {
    return (
      <button
        type="button"
        disabled
        title={`TODO: ${label} URL to be added`}
        aria-label={label}
        className="
          grid
          h-11
          w-full
          place-items-center
          rounded-xl
          border
          border-bone/10
          text-bone-2
          disabled:cursor-not-allowed
          disabled:opacity-40
        "
      >
        {children}
      </button>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="
        grid
        h-11
        w-full
        place-items-center
        rounded-xl
        border
        border-bone/10
        text-bone-2
        transition
        hover:border-cobalt
        hover:text-cobalt
        focus-visible:outline-none
        focus-visible:ring-2
        focus-visible:ring-cobalt
      "
    >
      {children}
    </a>
  );
}
import { createFileRoute } from "@tanstack/react-router";
import { Blocks, Handshake, MapPin, MessageCircle } from "lucide-react";

import {
  Chips,
  IconBox,
  PageHero,
  primaryButton,
  PrimaryLink,
  SectionHeading,
  TeamCard,
} from "@/components/site-content";
import { SiteLayout } from "@/components/site-layout";
import { breadcrumbSchema, seoHead } from "@/lib/seo";
import { team } from "@/lib/team";

const facts = [
  [
    Blocks,
    "What we build",
    "Business websites, landing pages, web applications, redesigns, and custom digital experiences.",
  ],
  [
    Handshake,
    "Direct collaboration",
    "We work directly with you from requirements and design through development, testing, and deployment.",
  ],
  [
    MapPin,
    "Based in Chennai",
    "Chennai, India. Working remotely with clients where the collaboration is a good fit.",
  ],
] as const;

export const Route = createFileRoute("/about")({
  head: () =>
    seoHead({
      title: "About Greybox — Web Design & Development Studio in Chennai",
      description:
        "Greybox is a web design and development studio based in Chennai, India, focused on thoughtful digital experiences for businesses and growing teams.",
      path: "/about",
      jsonLd: [
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ]),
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
        actions={<PrimaryLink to="/contact">Work with Greybox</PrimaryLink>}
      />

      <section className="page py-16 sm:py-20 lg:py-24">
        <SectionHeading
          eyebrow="THE TEAM"
          title={
            <>
              The people behind Greybox<span className="text-cobalt">.</span>
            </>
          }
          copy="Two builders. One focus — helping businesses move forward."
        />
        <div className="mx-auto mt-12 grid max-w-[880px] gap-5 sm:grid-cols-2 lg:gap-6">
          {team.map((member) => (
            <TeamCard key={member.name} member={member}>
              <Chips items={member.skills} />
              <a
                href={`https://wa.me/${member.phoneNumber.slice(1)}?text=${encodeURIComponent("Hello Greybox, I'd like to start a project.")}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`Chat with ${member.name} on WhatsApp`}
                className={`${primaryButton} mt-5 w-full`}
              >
                <MessageCircle size={18} strokeWidth={1.75} aria-hidden /> Chat on WhatsApp
              </a>
            </TeamCard>
          ))}
        </div>
      </section>

      <section className="border-t border-border bg-section">
        <div className="page grid gap-5 py-16 sm:py-20 md:grid-cols-3 lg:gap-6">
          {facts.map(([icon, title, text]) => (
            <article key={title} data-card="fact" className="glass-panel p-6">
              <IconBox icon={icon} />
              <h2 className="mt-5 text-xl font-semibold leading-snug">{title}</h2>
              <p className="mt-2 leading-relaxed text-bone-2">{text}</p>
            </article>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}

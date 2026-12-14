import { createFileRoute } from "@tanstack/react-router";
import {
  Clock,
  Handshake,
  Mail,
  MessageCircle,
  MessagesSquare,
  Phone,
  Rocket,
  Search,
} from "lucide-react";

import { Eyebrow, IconBox, PageHero, SectionHeading, StepPath } from "@/components/site-content";
import { SiteLayout } from "@/components/site-layout";
import { ContactCard, EnquiryCard } from "@/enquiry/EnquiryCard";
import { CONTACT } from "@/lib/contact";
import { breadcrumbSchema, seoHead } from "@/lib/seo";

const steps = [
  {
    number: "01",
    icon: MessagesSquare,
    title: "Tell us",
    text: "Share your idea, business, and what you need.",
  },
  {
    number: "02",
    icon: Search,
    title: "We review",
    text: "We understand the goals, scope, and requirements.",
  },
  {
    number: "03",
    icon: Handshake,
    title: "We discuss",
    text: "We agree on the right direction, scope, and next step.",
  },
  {
    number: "04",
    icon: Rocket,
    title: "We build",
    text: "Design, development, refinement, and final delivery.",
  },
];

export const Route = createFileRoute("/contact")({
  head: () =>
    seoHead({
      title: "Contact Greybox — Start a Web Project",
      description:
        "Contact Greybox, a Chennai web design and development studio, to discuss a business website, e-commerce store, web application or redesign.",
      path: "/contact",
      jsonLd: [
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ]),
      ],
    }),

  component: ContactPage,
});

function ContactPage() {
  return (
    <SiteLayout>
      <PageHero
        eyebrow="CONTACT"
        title="Have a project in mind?"
        copy="Tell us what you're building. We'll help shape the right digital experience for your business."
      />

      <section className="page grid gap-12 py-12 sm:py-16 lg:grid-cols-[1.25fr_1fr] lg:gap-16 lg:pb-24">
        <EnquiryCard
          eyebrow="START A PROJECT"
          title="Let's build something useful."
          copy="Share a few details about your project, and we'll review what you need before discussing the right approach."
        />

        <div>
          <Eyebrow>TALK TO THE TEAM</Eyebrow>
          <h2 className="mt-2 text-[28px] font-semibold leading-tight tracking-tight">
            Prefer a direct conversation?
          </h2>
          <p className="mt-2 leading-relaxed text-bone-2">
            Reach out directly. We&apos;re available for project discussions, questions, and initial
            ideas.
          </p>
          <div className="mt-7 grid gap-3 sm:max-lg:grid-cols-2">
            {[CONTACT.rokith, CONTACT.murasolimaran].map((person) => (
              <ContactCard
                key={person.phoneNumber}
                href={`tel:${person.phoneNumber}`}
                icon={Phone}
                label={person.name}
                value={person.displayNumber}
              />
            ))}
            <ContactCard
              href={CONTACT.whatsappUrl}
              icon={MessageCircle}
              label="WhatsApp"
              value="Start a conversation"
              external
            />
            <ContactCard
              href={`mailto:${CONTACT.email}`}
              icon={Mail}
              label="Email"
              value={CONTACT.email}
            />
          </div>
          <div className="mt-6 flex items-center gap-4 border-t border-border pt-6">
            <IconBox icon={Clock} />
            <div>
              <p className="font-medium">Response time</p>
              <p className="text-[15px] text-bone-2">Usually replies within 24–48 hours.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-section">
        <div className="page py-16 sm:py-20 lg:py-24">
          <SectionHeading eyebrow="HOW IT WORKS" title="Simple from first message to launch." />
          <StepPath steps={steps} columns={4} />
        </div>
      </section>
    </SiteLayout>
  );
}

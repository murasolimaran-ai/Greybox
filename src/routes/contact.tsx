import { createFileRoute } from "@tanstack/react-router";

import {
  ArrowUpRight,
  Clock,
  Mail,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react";

import { SiteLayout } from "@/components/site-layout";
import { PageHero } from "@/components/site-content";
import { CONTACT } from "@/lib/contact";
import { SITE_URL } from "@/lib/seo";

const SHOW_PROJECT_ENQUIRY_FORM = false;

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      {
        title: "Contact Greybox — Start a Web Project",
      },
      {
        name: "description",
        content:
          "Contact Greybox to discuss a website, landing page, web application, redesign, or custom development project.",
      },
      {
        property: "og:title",
        content: "Contact Greybox — Start a Web Project",
      },
      {
        property: "og:description",
        content:
          "Talk to Greybox about your web design and development project.",
      },
      {
        name: "twitter:card",
        content: "summary_large_image",
      },
    ],

    links: [
      {
        rel: "canonical",
        href: `${SITE_URL}/contact`,
      },
    ],
  }),

  component: ContactPage,
});

function ContactPage() {
  return (
    <SiteLayout>
      {/* ============================================================
          PAGE HERO
      ============================================================ */}

      <PageHero
        eyebrow="CONTACT"
        title="Have a project in mind?"
        copy="Tell us what you're building. We'll help shape the right digital experience for your business."
      />

      {/* ============================================================
          CONTACT CONTENT
      ============================================================ */}

      <section className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="grid items-start gap-12">

          {/* ========================================================
              PROJECT ENQUIRY
          ======================================================== */}

          {SHOW_PROJECT_ENQUIRY_FORM && (
            <div className="min-w-0 w-full">
              <div className="mb-8">
                <p className="font-mono text-[10px] uppercase tracking-[0.32em] text-cobalt">
                  START A PROJECT
                </p>

                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-bone sm:text-4xl">
                  Let&apos;s build something useful.
                </h2>

                <p className="mt-4 max-w-xl text-sm leading-[1.7] text-bone-2">
                  Share a few details about your project, and we&apos;ll review
                  what you need before discussing the right approach.
                </p>
              </div>

              <form
                className="grid w-full gap-5"
                onSubmit={(event) => event.preventDefault()}
              >
                {/* NAME */}

                <Field
                  label="Name"
                  name="name"
                  placeholder="Your name"
                  required
                />

                {/* MOBILE NUMBER */}

                <Field
                  label="Mobile Number"
                  name="phone"
                  type="tel"
                  placeholder="Your mobile number"
                  required
                />

                {/* EMAIL */}

                <Field
                  label="Email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  required
                />

                {/* PROJECT TYPE */}

                <label className="grid w-full gap-2 text-sm font-medium">
                  <span>Project type</span>

                  <select
                    name="projectType"
                    className="min-h-12 w-full rounded-xl border border-bone/15 bg-ink-2 px-4 text-bone outline-none transition focus:border-cobalt"
                    defaultValue="Business website"
                  >
                    <option>Business website</option>
                    <option>Landing page</option>
                    <option>Web application</option>
                    <option>UI/UX design</option>
                    <option>Website redesign</option>
                    <option>Custom development</option>
                  </select>
                </label>

                {/* BUDGET */}

                <label className="grid w-full gap-2 text-sm font-medium">
                  <span>Budget range</span>

                  <select
                    name="budget"
                    className="min-h-12 w-full rounded-xl border border-bone/15 bg-ink-2 px-4 text-bone outline-none transition focus:border-cobalt"
                    defaultValue="Prefer to discuss"
                  >
                    <option>Under ₹25,000</option>
                    <option>₹25,000 – ₹50,000</option>
                    <option>₹50,000 – ₹1,00,000</option>
                    <option>₹1,00,000+</option>
                    <option>Prefer to discuss</option>
                  </select>
                </label>

                {/* MESSAGE */}

                <label className="grid w-full gap-2 text-sm font-medium">
                  <span>Message</span>

                  <textarea
                    name="message"
                    rows={6}
                    required
                    placeholder="Tell us about your business, project, goals, or anything you already have in mind..."
                    className="w-full resize-y rounded-xl border border-bone/15 bg-ink-2 p-4 text-sm text-bone outline-none transition placeholder:text-bone-2/50 focus:border-cobalt"
                  />
                </label>

                {/* SEND BUTTON */}

                <button
                  type="submit"
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cobalt px-6 text-sm font-medium text-ink transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt sm:w-fit"
                >
                  Send project enquiry
                  <Send size={15} />
                </button>
              </form>
            </div>
          )}

          {/* ========================================================
              CONTACT
          ======================================================== */}

          <aside className="min-w-0 w-full">
            <div className="mb-8 max-w-[760px]">
              <p className="font-mono text-[10px] uppercase tracking-[0.32em] text-cobalt">
                TALK TO THE TEAM
              </p>

              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-bone">
                Prefer a direct conversation?
              </h2>

              <p className="mt-4 text-sm leading-[1.7] text-bone-2">
                Reach out directly. We&apos;re available for project
                discussions, questions, and initial ideas.
              </p>
            </div>

            {/* ======================================================
                CONTACT CARDS
            ====================================================== */}

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <ContactCard
                href={`tel:${CONTACT.rokith.phoneNumber}`}
                icon={<Phone size={18} />}
                label={CONTACT.rokith.name}
                value={CONTACT.rokith.displayNumber}
              />

              <ContactCard
                href={`tel:${CONTACT.murasolimaran.phoneNumber}`}
                icon={<Phone size={18} />}
                label={CONTACT.murasolimaran.name}
                value={CONTACT.murasolimaran.displayNumber}
              />

              <ContactCard
                href={CONTACT.whatsappUrl}
                icon={<MessageCircle size={18} />}
                label="WhatsApp"
                value="Start a conversation"
                external
              />

              <ContactCard
                href={`mailto:${CONTACT.email}`}
                icon={<Mail size={18} />}
                label="Email"
                value={CONTACT.email}
              />
            </div>

            {/* ======================================================
                RESPONSE TIME
            ====================================================== */}

            <div className="mt-6 border-t border-bone/10 pt-6">
              <div
                className="
                  flex w-full
                  items-center gap-4
                  rounded-xl
                  border border-bone/10
                  bg-ink-2
                  px-4 py-4
                  transition-colors duration-200
                  hover:border-cobalt/40
                  sm:px-5 sm:py-4
                "
              >
                {/* CLOCK */}

                <div
                  className="
                    grid size-11 shrink-0
                    place-items-center
                    rounded-lg
                    border border-cobalt/30
                    text-cobalt
                  "
                >
                  <Clock
                    size={20}
                    strokeWidth={1.8}
                  />
                </div>

                {/* RESPONSE CONTENT */}

                <div className="min-w-0 flex-1">
                  <p
                    className="
                      font-mono
                      text-[10px]
                      uppercase
                      tracking-[0.24em]
                      text-cobalt
                    "
                  >
                    RESPONSE TIME
                  </p>

                  <p className="mt-1 text-sm leading-relaxed text-bone-2">
                    Usually replies within 24–48 hours.
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* ============================================================
            PROCESS
        ============================================================ */}

        <div className="mt-20 border-t border-bone/10 pt-10 lg:mt-24">
          <div className="grid gap-8 lg:grid-cols-[0.85fr_1.5fr] lg:gap-16">

            {/* PROCESS INTRO */}

            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.32em] text-cobalt">
                HOW IT WORKS
              </p>

              <h2 className="mt-3 max-w-sm text-3xl font-semibold tracking-tight text-bone">
                Simple from first message to launch.
              </h2>
            </div>

            {/* PROCESS STEPS */}

            <div className="grid gap-0 sm:grid-cols-2 lg:grid-cols-4">
              <ProcessStep
                number="01"
                title="Tell us"
                copy="Share your idea, business, and what you need."
              />

              <ProcessStep
                number="02"
                title="We review"
                copy="We understand the goals, scope, and requirements."
              />

              <ProcessStep
                number="03"
                title="We discuss"
                copy="We agree on the right direction, scope, and next step."
              />

              <ProcessStep
                number="04"
                title="We build"
                copy="Design, development, refinement, and final delivery."
              />
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}


/* ======================================================================
   FIELD
====================================================================== */

function Field({
  label,
  name,
  type = "text",
  placeholder,
  required = false,
}: {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="grid w-full gap-2 text-sm font-medium">
      <span>{label}</span>

      <input
        name={name}
        type={type}
        placeholder={placeholder}
        required={required}
        className="
          min-h-12 w-full
          rounded-xl
          border border-bone/15
          bg-ink-2
          px-4
          text-bone
          outline-none
          transition
          placeholder:text-bone-2/50
          focus:border-cobalt
        "
      />
    </label>
  );
}


/* ======================================================================
   CONTACT CARD
====================================================================== */

function ContactCard({
  href,
  icon,
  label,
  value,
  external = false,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  value: string;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
      className="
        group
        flex min-h-[76px]
        items-center gap-4
        rounded-xl
        border border-bone/10
        bg-ink-2
        px-5
        transition-colors
        duration-200
        hover:border-cobalt/50
        focus-visible:outline-none
        focus-visible:ring-2
        focus-visible:ring-cobalt
      "
    >
      {/* ICON */}

      <span
        className="
          grid size-10 shrink-0
          place-items-center
          rounded-lg
          border border-bone/10
          text-cobalt
          transition
          group-hover:border-cobalt/40
        "
      >
        {icon}
      </span>

      {/* CONTENT */}

      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-bone">
          {label}
        </span>

        <span className="mt-1 block truncate text-xs text-bone-2">
          {value}
        </span>
      </span>

      {/* ARROW */}

      <ArrowUpRight
        size={15}
        className="
          shrink-0
          text-bone-2
          transition
          group-hover:-translate-y-0.5
          group-hover:translate-x-0.5
          group-hover:text-cobalt
        "
      />
    </a>
  );
}


/* ======================================================================
   PROCESS STEP
====================================================================== */

function ProcessStep({
  number,
  title,
  copy,
}: {
  number: string;
  title: string;
  copy: string;
}) {
  return (
    <div
      className="
        border-t
        border-bone/10
        py-5
        sm:px-5
        lg:min-h-[190px]
        lg:border-l
        lg:border-t-0
        lg:first:border-l-0
      "
    >
      <div className="font-mono text-[10px] tracking-[0.25em] text-cobalt">
        {number}
      </div>

      <h3 className="mt-5 text-base font-semibold text-bone">
        {title}
      </h3>

      <p className="mt-2 max-w-[210px] text-xs leading-[1.65] text-bone-2">
        {copy}
      </p>
    </div>
  );
}
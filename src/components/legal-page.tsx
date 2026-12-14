import { Link } from "@tanstack/react-router";
import { Mail, MessageCircle, Phone } from "lucide-react";
import type { ReactNode } from "react";

import { CONTACT } from "@/lib/contact";
import { secondaryButton } from "./site-content";
import { SiteLayout } from "./site-layout";

type LegalSection = { title: string; content: ReactNode };

export function LegalPage({
  title,
  introduction,
  sections,
  updated = "September 2026",
}: {
  title: string;
  introduction: string;
  sections: LegalSection[];
  updated?: string;
}) {
  const icon = { size: 18, strokeWidth: 1.75, "aria-hidden": true } as const;
  const link =
    "focus-ring inline-flex min-h-11 items-center gap-3 rounded transition-colors hover:text-cobalt";
  return (
    <SiteLayout>
      <article className="page pb-24 pt-14 sm:pb-32 sm:pt-20">
        <div className="max-w-3xl">
          <h1 className="text-4xl font-semibold leading-[1.06] tracking-tight sm:text-5xl lg:text-6xl">
            {title}
          </h1>
          <p className="mt-5 text-muted">Last updated: {updated}</p>
          <p className="mt-8 text-lg leading-relaxed text-bone-2">{introduction}</p>
          <div className="mt-12 space-y-10">
            {sections.map((section) => (
              <section key={section.title}>
                <h2 className="text-2xl font-semibold tracking-tight">{section.title}</h2>
                <div className="mt-3 space-y-4 leading-relaxed text-bone-2">{section.content}</div>
              </section>
            ))}
          </div>
          <section className="glass-panel mt-14 p-6 sm:p-8">
            <h2 className="text-xl font-semibold">Contact Greybox</h2>
            <p className="mt-2 text-bone-2">Chennai, India · Working remotely</p>
            <div className="mt-4 grid justify-items-start gap-x-8 sm:grid-cols-2">
              <a href={`tel:${CONTACT.rokith.phoneNumber}`} className={link}>
                <Phone {...icon} /> {CONTACT.rokith.displayNumber}
              </a>
              <a href={CONTACT.whatsappUrl} target="_blank" rel="noreferrer" className={link}>
                <MessageCircle {...icon} /> WhatsApp {CONTACT.murasolimaran.displayNumber}
              </a>
              <a href={`mailto:${CONTACT.email}`} className={link}>
                <Mail {...icon} /> {CONTACT.email}
              </a>
            </div>
          </section>
          <Link to="/" className={`${secondaryButton} mt-10`}>
            Back to Home
          </Link>
        </div>
      </article>
    </SiteLayout>
  );
}

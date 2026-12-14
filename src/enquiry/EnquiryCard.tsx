import { ArrowRight, type LucideIcon } from "lucide-react";

import { Eyebrow, IconBox } from "@/components/site-content";
import { EnquiryForm } from "./EnquiryForm";

/** The enquiry form with its title. Used on the homepage and on Contact. */
export function EnquiryCard({
  eyebrow,
  title,
  copy,
}: {
  eyebrow: string;
  title: string;
  copy: string;
}) {
  return (
    <div id="enquiry" className="glass-panel scroll-mt-24 p-5 sm:p-8">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-2 text-[28px] font-semibold leading-tight tracking-tight">{title}</h2>
      <p className="mt-2 leading-relaxed text-bone-2">{copy}</p>
      <div className="mt-7">
        <EnquiryForm />
      </div>
    </div>
  );
}

/** One way to reach Greybox: a phone number, WhatsApp or email. */
export function ContactCard({
  href,
  icon,
  label,
  value,
  external = false,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  value: string;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      data-card="contact"
      className="focus-ring group glass-panel glow-card flex min-w-0 items-center gap-4 p-5"
    >
      <IconBox icon={icon} />
      <span className="min-w-0 flex-1">
        <span className="block font-medium leading-snug">{label}</span>
        <span className="mt-0.5 block break-words text-[15px] leading-snug tabular-nums text-bone-2">
          {value}
        </span>
      </span>
      <ArrowRight
        size={18}
        strokeWidth={1.75}
        aria-hidden
        className="shrink-0 text-muted transition-colors group-hover:text-cobalt"
      />
    </a>
  );
}

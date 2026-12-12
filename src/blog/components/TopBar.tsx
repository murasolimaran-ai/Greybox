import { CalendarDays, Clock } from "lucide-react";
import { useEffect, useState } from "react";

import type { Brand } from "@/blog/types";
import { mediaUrl } from "@/blog/utils/media";
import { SOCIAL_NAMES, SocialIcon } from "./icons";

const DATE = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});
const TIME = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

/** The time is filled in by the browser, so a cached page never shows an old one. */
function Clockface() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (!now) return <span className="gb-clock" />;
  return (
    <span className="gb-clock">
      <CalendarDays size={14} aria-hidden />
      <time dateTime={now.toISOString()}>{DATE.format(now)}</time>
      <span aria-hidden>|</span>
      <Clock size={14} aria-hidden className="gb-wide" />
      <span>{TIME.format(now)} IST</span>
    </span>
  );
}

export const logoSrc = (brand: Brand) =>
  brand.logoPath ? mediaUrl(brand.logoPath) : "/greybox-logo-192.png";

const FALLBACK_LOGO = "/greybox-logo-192.png";

/** The brand logo. If the saved file is missing or broken, the default logo shows instead. */
export function BrandLogo({
  brand,
  size,
  decorative = false,
  lazy = false,
}: {
  brand: Brand;
  size: number;
  decorative?: boolean;
  lazy?: boolean;
}) {
  const company = brand.companyName || "GreyBox Technologies";
  return (
    <img
      src={logoSrc(brand)}
      alt={decorative ? "" : `${company} logo`}
      width={size}
      height={size}
      {...(lazy ? { loading: "lazy" as const } : {})}
      ref={(img) => {
        if (img && img.complete && img.naturalWidth === 0 && !img.src.endsWith(FALLBACK_LOGO)) {
          img.src = FALLBACK_LOGO;
        }
      }}
      onError={(e) => {
        const img = e.currentTarget;
        if (!img.src.endsWith(FALLBACK_LOGO)) img.src = FALLBACK_LOGO;
      }}
    />
  );
}

type Item = "profile" | "facebook" | "instagram" | "linkedin" | "x" | "reddit";

const TOP: Item[] = ["profile", "linkedin", "x", "reddit"];
export const FOOTER: Item[] = ["facebook", "instagram", "linkedin", "x", "reddit", "profile"];

export function SocialLinks({ brand, items = TOP }: { brand: Brand; items?: Item[] }) {
  const company = brand.companyName || "GreyBox Technologies";
  return (
    <div className="gb-socials">
      {items.map((name) => {
        if (name === "profile") {
          return brand.showProfile === false ? null : (
            <a
              key={name}
              data-net={name}
              href={brand.profile || brand.websiteUrl || "/"}
              aria-label={`${company} profile`}
              {...(brand.profile ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              <BrandLogo brand={brand} size={20} decorative />
            </a>
          );
        }
        // A network without a link is not shown.
        return brand[name] ? (
          <a
            key={name}
            data-net={name}
            href={brand[name]}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${company} on ${SOCIAL_NAMES[name]}`}
          >
            <SocialIcon name={name} />
          </a>
        ) : null;
      })}
    </div>
  );
}

export function TopBar({ brand }: { brand: Brand }) {
  return (
    <div className="gb-topbar">
      <div className="gb-wrap">
        <Clockface />
        <SocialLinks brand={brand} />
      </div>
    </div>
  );
}

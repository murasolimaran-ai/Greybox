export const SITE_URL = "https://greybox.company";

const AREA_SERVED = [
  { "@type": "AdministrativeArea", name: "Tamil Nadu" },
  { "@type": "AdministrativeArea", name: "Karnataka" },
  { "@type": "City", name: "Chennai" },
  { "@type": "City", name: "Bengaluru" },
  { "@type": "Country", name: "India" },
];

export const organizationSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "GreyBox Technologies",
      alternateName: ["GreyBox", "Greybox"],
      url: SITE_URL,
      logo: `${SITE_URL}/greybox-logo-512.png`,
      description:
        "Greybox is an independent web design and development studio based in Chennai, India, building business websites, e-commerce platforms, web applications and custom software for businesses across Tamil Nadu and Bengaluru.",
      email: "hello@greybox.company",
      telephone: "+91 99406 94563",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Chennai",
        addressRegion: "Tamil Nadu",
        addressCountry: "IN",
      },
      areaServed: AREA_SERVED,
      founder: [
        { "@id": `${SITE_URL}/about#murasolimaran` },
        { "@id": `${SITE_URL}/about#rokith` },
      ],
    },
    {
      "@type": "Person",
      "@id": `${SITE_URL}/about#murasolimaran`,
      name: "Murasolimaran E",
      alternateName: "Murasoli Maran",
      jobTitle: "Co-founder, UI/UX and Frontend Developer",
      url: `${SITE_URL}/about`,
      worksFor: { "@id": `${SITE_URL}/#organization` },
      sameAs: [
        "https://github.com/murasolimaran-ai",
        "https://www.linkedin.com/in/murasoli-maran/",
      ],
    },
    {
      "@type": "Person",
      "@id": `${SITE_URL}/about#rokith`,
      name: "Rokith M",
      jobTitle: "Co-founder and Web Developer",
      url: `${SITE_URL}/about`,
      worksFor: { "@id": `${SITE_URL}/#organization` },
      sameAs: ["https://github.com/rokith1125-hub", "https://www.linkedin.com/in/rokith-m"],
    },
    ...(
      [
        ["Services", "/services"],
        ["Work", "/work"],
        ["About", "/about"],
        ["Blog", "/blog"],
        ["Contact", "/contact"],
      ] as const
    ).map(([name, path]) => ({
      "@type": "SiteNavigationElement",
      "@id": `${SITE_URL}${path}#nav`,
      name,
      url: `${SITE_URL}${path}`,
    })),
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "GreyBox Technologies",
      url: SITE_URL,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

export const DEFAULT_OG_IMAGE = `${SITE_URL}/greybox-logo.png`;

type JsonLd = Record<string, unknown>;

/** Builds a complete, consistent <head> definition for a public page. */
export function seoHead({
  title,
  description,
  path,
  type = "website",
  image = DEFAULT_OG_IMAGE,
  jsonLd = [],
}: {
  title: string;
  description: string;
  /** Path beginning with "/" ("/" for the homepage). No trailing slash otherwise. */
  path: string;
  type?: "website" | "article";
  image?: string;
  jsonLd?: JsonLd[];
}) {
  const url = path === "/" ? SITE_URL : `${SITE_URL}${path}`;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "index,follow,max-image-preview:large" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: type },
      { property: "og:url", content: url },
      { property: "og:site_name", content: "Greybox" },
      { property: "og:locale", content: "en_IN" },
      { property: "og:image", content: image },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: image },
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: jsonLd.map((data) => ({
      type: "application/ld+json",
      children: JSON.stringify(data),
    })),
  };
}

export const breadcrumbSchema = (items: { name: string; path: string }[]): JsonLd => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    item: item.path === "/" ? SITE_URL : `${SITE_URL}${item.path}`,
  })),
});

export const serviceSchema = (s: { name: string; description: string; path: string }): JsonLd => ({
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": `${SITE_URL}${s.path}#service`,
  name: s.name,
  description: s.description,
  url: `${SITE_URL}${s.path}`,
  serviceType: s.name,
  provider: { "@id": `${SITE_URL}/#organization` },
  areaServed: AREA_SERVED,
});

export const articleSchema = (a: {
  headline: string;
  description: string;
  path: string;
  datePublished: string;
  dateModified: string;
}): JsonLd => ({
  "@context": "https://schema.org",
  "@type": "Article",
  headline: a.headline,
  description: a.description,
  mainEntityOfPage: `${SITE_URL}${a.path}`,
  datePublished: a.datePublished,
  dateModified: a.dateModified,
  image: DEFAULT_OG_IMAGE,
  author: { "@id": `${SITE_URL}/#organization` },
  publisher: { "@id": `${SITE_URL}/#organization` },
});

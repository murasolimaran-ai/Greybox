export const SITE_URL = "https://www.greybox.company";

export const organizationSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "Greybox",
      url: SITE_URL,
      logo: `${SITE_URL}/greybox-logo.png`,
      description: "Greybox is an independent web design and development studio in Chennai, India, building business websites, landing pages, website redesigns, web applications, and custom digital experiences.",
      email: "greybox885@gmail.com",
      telephone: "+91 99406 94563",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Chennai",
        addressRegion: "Tamil Nadu",
        addressCountry: "IN",
      },
      areaServed: [
        { "@type": "City", name: "Chennai" },
        { "@type": "Country", name: "India" },
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "Greybox",
      url: SITE_URL,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

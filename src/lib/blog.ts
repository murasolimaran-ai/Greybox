export type Block =
  | { type: "h2"; text: string }
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] };

export type Article = {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  published: string; // ISO date
  updated: string;
  readingMinutes: number;
  relatedServices: string[];
  body: Block[];
};

/** Inline links use [label](/path) syntax and are rendered by the blog route. */
export const articles: Article[] = [
  {
    slug: "how-much-does-a-business-website-cost-in-india",
    title: "What decides the cost of a business website in India?",
    seoTitle: "What Decides the Cost of a Business Website in India?",
    description:
      "A practical guide to the factors that set the price of a business website in India: pages, design, features, content and ongoing support.",
    published: "2026-12-10",
    updated: "2026-12-10",
    readingMinutes: 5,
    relatedServices: ["business-website-development", "ecommerce-website-development"],
    body: [
      { type: "p", text: "“How much will a website cost?” is the first question most business owners ask, and the honest answer is that it depends on what you need. Instead of quoting a number that would not apply to your project, this guide explains what actually moves the price so you can compare proposals sensibly." },
      { type: "h2", text: "1. Number and type of pages" },
      { type: "p", text: "A five-page website that introduces your business is a very different job from a site with dozens of service pages, a blog and a product catalogue. Every page needs structure, design, content and testing." },
      { type: "h2", text: "2. Design depth" },
      { type: "p", text: "A custom design built around your brand takes more time than adapting an existing template. Custom design is usually worth it when the website is a core way customers judge you." },
      { type: "h2", text: "3. Functionality" },
      { type: "ul", items: ["Simple contact or enquiry forms are quick to add.", "Booking, payments, user accounts and dashboards add design, development and testing time.", "Integrations with other tools, such as payment gateways or messaging, add scope.", "A full online store is a larger project than a brochure site."] },
      { type: "p", text: "If you need an online shop, read about [e-commerce website development](/services/ecommerce-website-development). If you need booking or dashboards, see [web application development](/services/web-application-development)." },
      { type: "h2", text: "4. Content" },
      { type: "p", text: "Clear text, accurate service descriptions and good photographs make a website work. If content has to be written or edited from scratch, plan time and budget for it." },
      { type: "h2", text: "5. Search, performance and accessibility" },
      { type: "p", text: "Technical foundations such as fast loading, good headings, unique page titles and a sitemap should not be optional extras. Ask any provider whether they are included." },
      { type: "h2", text: "6. Hosting, domain and support after launch" },
      { type: "p", text: "Domain registration, hosting and any ongoing maintenance are usually separate from the build. Ask what happens if something breaks or you want a change six months later." },
      { type: "h2", text: "How to compare proposals" },
      { type: "ul", items: ["Ask for a written scope listing pages, features and deliverables.", "Check who owns the code and the design files at handover.", "Confirm what is included after launch.", "Be cautious of any price that cannot be explained by the scope."] },
      { type: "p", text: "At Greybox we give a written quote after understanding your requirements. If you would like to talk through your project, [contact us](/contact) or read about our [business website development](/services/business-website-development) service." },
    ],
  },
  {
    slug: "website-redesign-checklist",
    title: "Website redesign checklist: when to redesign and what to protect",
    seoTitle: "Website Redesign Checklist: What to Fix and What to Protect",
    description:
      "Should you redesign or improve your current site? A checklist of warning signs, and the SEO and content you should protect during a redesign.",
    published: "2026-12-10",
    updated: "2026-12-10",
    readingMinutes: 5,
    relatedServices: ["website-redesign", "business-website-development"],
    body: [
      { type: "p", text: "A redesign can improve how a business is presented, but it can also remove pages that were quietly bringing in visitors. This checklist helps you decide whether you need one, and what to protect if you go ahead." },
      { type: "h2", text: "Signs it may be time to redesign" },
      { type: "ul", items: ["The site is hard to use or read on a phone.", "Visitors cannot quickly tell what you offer or how to contact you.", "Pages load slowly.", "The design no longer matches your brand.", "Updating content is difficult or requires a developer for small changes.", "The site was built on technology that is no longer maintained."] },
      { type: "h2", text: "When a smaller fix is enough" },
      { type: "p", text: "If the structure is sound and only a few pages are weak, improving copy, images and speed may be better value than a full rebuild." },
      { type: "h2", text: "What to protect during a redesign" },
      { type: "ul", items: ["Keep a list of every existing URL before you start.", "Redirect any URL that changes to its closest new equivalent with a permanent (301) redirect.", "Keep page content that already performs, and improve it rather than deleting it.", "Carry over page titles and descriptions unless you are deliberately improving them.", "Check Google Search Console for pages that receive impressions today."] },
      { type: "h2", text: "After launch" },
      { type: "ul", items: ["Submit the updated sitemap in Search Console.", "Check for crawl errors and broken links.", "Test forms, phone links and WhatsApp buttons.", "Review page speed on a mobile device."] },
      { type: "p", text: "Our [website redesign service](/services/website-redesign) starts with an audit of your current site and a redirect plan. To discuss your site, [get in touch](/contact)." },
    ],
  },
  {
    slug: "landing-page-vs-website",
    title: "Landing page or full website: which does your business need?",
    seoTitle: "Landing Page vs Website: Which Does Your Business Need?",
    description:
      "Landing page or full website? Learn the difference, when each makes sense and how to choose for a campaign, a launch or a growing business.",
    published: "2026-12-10",
    updated: "2026-12-10",
    readingMinutes: 4,
    relatedServices: ["landing-page-development", "business-website-development"],
    body: [
      { type: "p", text: "Both a landing page and a website can bring in enquiries, but they do different jobs. Choosing the right one saves money and gives visitors a clearer path." },
      { type: "h2", text: "What a landing page is for" },
      { type: "p", text: "A landing page promotes one offer or service and asks for one action, such as a call, an enquiry or a booking. Navigation is minimal so nothing distracts from the action." },
      { type: "h2", text: "What a website is for" },
      { type: "p", text: "A website presents the whole business: services, background, proof, contact details and, if useful, a blog. It supports many kinds of visitors and many search topics." },
      { type: "h2", text: "How to choose" },
      { type: "ul", items: ["Promoting one campaign, event or launch? Start with a landing page.", "Offering several services, or needing to build trust over time? Build a website.", "Need both? Many businesses begin with a landing page and grow into a full site.", "Relying on search traffic for many topics? A website with a page per service is a stronger base."] },
      { type: "h2", text: "Do not forget the basics" },
      { type: "p", text: "Whichever you choose, it needs to load quickly, work on a phone, and say clearly who you help and how to contact you." },
      { type: "p", text: "Explore our [landing page development](/services/landing-page-development) and [business website development](/services/business-website-development) services, or [contact Greybox](/contact) to talk through which fits." },
    ],
  },
];

export const getArticle = (slug: string) => articles.find((a) => a.slug === slug);

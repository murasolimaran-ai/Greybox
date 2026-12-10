export type ServicePageContent = {
  slug: string;
  /** Short name used in links, breadcrumbs and schema. */
  name: string;
  /** <title> — keep under ~60 characters. */
  seoTitle: string;
  /** Meta description — keep under ~155 characters. */
  seoDescription: string;
  h1: string;
  intro: string;
  whoFor: string;
  benefits: [string, string][];
  features: string[];
  process: [string, string][];
  faqs: [string, string][];
  /** Slugs from src/lib/projects.ts shown as sample projects. */
  projectSlugs: string[];
  related: string[];
};

export const servicePages: ServicePageContent[] = [
  {
    slug: "business-website-development",
    name: "Business Website Development",
    seoTitle: "Business Website Development in Chennai | Greybox",
    seoDescription:
      "Greybox designs and builds fast, responsive business websites in Chennai that explain what you do and make it easy for customers to contact you.",
    h1: "Business website development that turns visitors into enquiries",
    intro:
      "Your website is usually the first place a customer checks before they call, visit or buy. We design and build business websites that say clearly what you do, who you do it for and how to get in touch, and that load quickly on the phones most of your visitors use.",
    whoFor:
      "Small and growing businesses, clinics, restaurants, studios, trades and professional services that need a credible online home rather than a template with placeholder text.",
    benefits: [
      ["Clear message", "Page structure and copy are planned around the questions your customers actually ask, so the next step is obvious."],
      ["Works on every screen", "Layouts are designed mobile-first and tested on phones, tablets and desktops."],
      ["Found by search engines", "Semantic HTML, sensible headings, unique page titles and descriptions and a sitemap are part of the build, not an add-on."],
      ["Easy to enquire", "Phone, WhatsApp, email and enquiry paths are placed where visitors look for them."],
    ],
    features: [
      "Page-by-page content and structure plan",
      "Custom responsive design in your brand colours and type",
      "Contact, WhatsApp and enquiry integration",
      "Technical SEO foundations: metadata, structured data, sitemap",
      "Image optimisation and performance tuning",
      "Deployment, domain set-up and handover",
    ],
    process: [
      ["Discover", "We learn about your business, customers and goals, and agree the pages and content needed."],
      ["Design", "We shape the structure and visual direction, then refine it with your feedback."],
      ["Build", "We develop the site with React and modern tooling, then test it across devices and browsers."],
      ["Launch", "We deploy, connect your domain and hand over, with notes on how to keep the site healthy."],
    ],
    faqs: [
      ["What is included in a business website?", "Scope depends on the pages and features you need. Typical projects include a home page, service pages, an about page, a contact route and the technical foundations for search. We confirm the scope in a written proposal before work starts."],
      ["Can you write the content?", "We can help structure and edit your content so it is clear and consistent. We work best when you provide the facts about your business, such as services, location and process, and we shape them for the web."],
      ["Will my site show up on Google?", "A well-built site is easier for search engines to crawl and understand, but rankings depend on competition, content and time. We do not promise specific positions."],
    ],
    projectSlugs: ["careplus-family-clinic", "aureon-buildworks", "lumora-studios"],
    related: ["landing-page-development", "website-redesign", "ecommerce-website-development"],
  },
  {
    slug: "ecommerce-website-development",
    name: "E-Commerce Website Development",
    seoTitle: "E-Commerce Website Development | Greybox Chennai",
    seoDescription:
      "Custom e-commerce website development from Greybox in Chennai: clear product browsing, simple ordering flows and fast mobile storefronts for small brands.",
    h1: "E-commerce website development for brands that sell online",
    intro:
      "A good online store makes it easy to find a product, trust the brand and complete an order. We build e-commerce websites with clean product browsing, simple ordering flows and the performance that mobile shoppers expect.",
    whoFor:
      "Food brands, boutiques, local retailers and small manufacturers who want a storefront shaped around their products instead of a generic marketplace listing.",
    benefits: [
      ["Product-first layout", "Categories, product pages and filters are designed so shoppers reach the right item quickly."],
      ["Simple ordering", "Short, clear flows for cart, checkout and order enquiries reduce drop-off."],
      ["Fast on mobile", "Optimised images and lean code keep product pages quick on ordinary connections."],
      ["Yours to grow", "The code is clean and documented, so new products, categories and integrations can be added later."],
    ],
    features: [
      "Product catalogue and category structure",
      "Cart, checkout or order-by-enquiry flow",
      "Payment gateway and delivery integrations where required",
      "Product page structured data where appropriate",
      "Admin or content management approach agreed per project",
      "Image optimisation for large product galleries",
    ],
    process: [
      ["Plan the catalogue", "We map products, categories and the buying journey you want customers to follow."],
      ["Design the storefront", "We design product, cart and checkout screens that reflect your brand."],
      ["Build and integrate", "We build the storefront and connect payments, notifications or inventory tools as scoped."],
      ["Test and launch", "We test ordering end to end on real devices before going live."],
    ],
    faqs: [
      ["Which platform do you use?", "We build custom storefronts with React and connect the services your business needs. The right approach, custom or a hosted commerce service, is discussed once we understand your catalogue and budget."],
      ["Can you add payments?", "Yes, payment gateway integration is possible where the project scope includes it. Provider fees and compliance requirements are discussed during planning."],
      ["Do you provide product photography?", "No, we work with the photos you provide, and we optimise and present them well."],
    ],
    projectSlugs: ["ember-spice-restaurant-ecommerce", "suvarna-tailors-boutique", "meridian-roast"],
    related: ["web-application-development", "business-website-development", "landing-page-development"],
  },
  {
    slug: "web-application-development",
    name: "Web Application Development",
    seoTitle: "Custom Web Application Development | Greybox",
    seoDescription:
      "Greybox builds custom web applications in React and TypeScript: booking systems, dashboards and internal tools shaped around your real workflows.",
    h1: "Custom web application development shaped around your workflow",
    intro:
      "When a brochure website is not enough, a web application can take bookings, manage records or give your team and customers a secure place to work. We design and build custom web applications around how your business actually operates.",
    whoFor:
      "Businesses replacing phone, paper or spreadsheet workflows with bookings, dashboards, customer portals or internal tools.",
    benefits: [
      ["Built for your process", "We start from your workflow, not a template, so the tool fits the way you work."],
      ["Modern stack", "React, TypeScript and proven backend services give you a maintainable foundation."],
      ["Responsive by default", "Staff and customers can use the application on a phone as comfortably as on a desktop."],
      ["Grows in stages", "We can ship a focused first version and extend it as real usage shows what matters."],
    ],
    features: [
      "Booking, scheduling and enquiry flows",
      "Dashboards and management screens",
      "Authentication and role-based access where required",
      "API and database design with third-party integrations",
      "Form validation and accessible interfaces",
      "Deployment, environment set-up and handover documentation",
    ],
    process: [
      ["Define the workflow", "We map who uses the application, what they need to do and what success looks like."],
      ["Prototype", "We design key screens and flows so you can react to something concrete."],
      ["Develop iteratively", "We build in stages, sharing working software for feedback."],
      ["Release and support", "We deploy, document and agree how ongoing changes will be handled."],
    ],
    faqs: [
      ["Do you handle the backend as well?", "Yes. We can build the frontend, backend, database and deployment so there is no gap between design and a working product."],
      ["How long will it take?", "It depends on scope and how quickly feedback is available. We give a realistic estimate after reviewing the requirements, not before."],
      ["Can you improve an application we already have?", "Often yes. We review the existing code and then agree whether to extend, refactor or rebuild parts of it."],
    ],
    projectSlugs: ["prime-detailing", "careplus-family-clinic", "namma-grand-mandapam"],
    related: ["ecommerce-website-development", "business-website-development", "website-redesign"],
  },
  {
    slug: "custom-software-development",
    name: "Custom Software Development (ERP, CRM, POS)",
    seoTitle: "Custom Software: ERP, CRM & POS Development | Greybox",
    seoDescription:
      "Greybox builds custom ERP, CRM and POS systems and other tailor-made business software for businesses across Tamil Nadu and Bengaluru.",
    h1: "Custom ERP, CRM and POS software built around how you operate",
    intro:
      "Off-the-shelf software often forces your business to fit the tool. We build custom business systems, including POS billing, CRM and ERP, shaped around your real processes, plus any other custom solution your operations need.",
    whoFor:
      "Retail, service and trading businesses that run billing, customer follow-ups, inventory or operations on spreadsheets, paper or disconnected tools.",
    benefits: [
      ["Fits your process", "We start from how your team works today, so the system matches your operations instead of a generic template."],
      ["One place for your data", "Sales, customers, stock and reports can live in one system rather than scattered files."],
      ["Grows with you", "We ship a focused first version and add modules as real usage shows what matters."],
      ["Works on any device", "Staff can use the system from a counter PC, tablet or phone through the browser."],
    ],
    features: [
      "POS: billing, product catalogue, stock updates, invoices and daily sales reports",
      "CRM: customer records, enquiry and lead tracking, follow-up reminders and history",
      "ERP: inventory, purchasing, orders, finance records and role-based access",
      "Dashboards and reports tailored to your decisions",
      "Integrations with payments, messaging, accounting and other tools you already use",
      "Deployment, data migration, handover documentation and support",
    ],
    process: [
      ["Understand operations", "We map your current workflow, users, data and the problems you want solved."],
      ["Scope the first release", "We agree a focused first version and the order in which further modules will follow."],
      ["Build and review", "We develop in stages and share working software so you can test it with real tasks."],
      ["Launch and support", "We deploy, move your existing data where needed, document the system and agree ongoing support."],
    ],
    faqs: [
      ["Do you build POS, CRM and ERP systems?", "Yes. We build POS billing, CRM and ERP-style systems, and other custom solutions, scoped around your specific business needs."],
      ["Can you start small and add modules later?", "Yes. Many businesses begin with billing or customer tracking and extend into inventory, reports and more over time."],
      ["Can you connect it to tools we already use?", "Often yes. We review the tools and APIs involved and tell you what can be integrated before work begins."],
      ["How do you price a custom system?", "Cost depends on scope, so we give a quote after understanding your requirements rather than a generic price list."],
    ],
    projectSlugs: ["prime-detailing", "careplus-family-clinic"],
    related: ["web-application-development", "ecommerce-website-development", "business-website-development"],
  },
  {
    slug: "website-redesign",
    name: "Website Redesign",
    seoTitle: "Website Redesign Services in Chennai | Greybox",
    seoDescription:
      "Website redesign services from Greybox: a clearer structure, modern responsive design and better performance for sites that have outgrown their layout.",
    h1: "Website redesign services for sites that have outgrown their design",
    intro:
      "If your website looks dated, is hard to use on a phone or no longer reflects your business, a redesign can fix the structure, content and performance together. We rebuild with care so that what already works is kept and what does not is improved.",
    whoFor:
      "Businesses with an existing website that is slow, difficult to update, not mobile friendly or no longer matches how the business presents itself.",
    benefits: [
      ["Clearer structure", "We reorganise pages and navigation around what visitors need to find."],
      ["Modern, responsive design", "A cleaner visual hierarchy that works on phones, tablets and desktops."],
      ["Protects existing visibility", "We review current URLs and set up redirects so pages that are already indexed are not lost."],
      ["Better performance", "Lighter code and optimised images reduce load times."],
    ],
    features: [
      "Review of the current site, content and URLs",
      "Updated information architecture and page layouts",
      "Responsive redesign in line with your brand",
      "301 redirect planning for changed URLs",
      "Metadata, heading and internal link clean-up",
      "Accessibility and performance improvements",
    ],
    process: [
      ["Audit", "We review the current site, its content, structure and technical issues."],
      ["Plan", "We agree what to keep, change or remove, including a URL and redirect plan."],
      ["Redesign and rebuild", "We design and develop the new site, usually on a staging address first."],
      ["Launch carefully", "We deploy, apply redirects and check the new site for errors."],
    ],
    faqs: [
      ["Will a redesign hurt our Google rankings?", "A careful redesign should not. Problems usually come from changed URLs without redirects or removed content. We plan redirects and keep valuable content to reduce that risk, but no outcome can be guaranteed."],
      ["Can you keep our existing content?", "Yes. We reuse what is accurate and useful, and suggest edits where content is out of date or unclear."],
      ["Do we need a new domain?", "No. We normally keep your existing domain."],
    ],
    projectSlugs: ["kolam-dining-room", "the-cut-groom", "titan-fitness-gym"],
    related: ["business-website-development", "landing-page-development", "web-application-development"],
  },
  {
    slug: "landing-page-development",
    name: "Landing Page Development",
    seoTitle: "Landing Page Development Services | Greybox Chennai",
    seoDescription:
      "Landing page development from Greybox: fast, focused pages built around one clear message and one next step for your campaign, launch or service.",
    h1: "Landing page development focused on one clear action",
    intro:
      "A landing page has one job: to get a visitor to take one step. We design and build fast, focused pages for a service, campaign, launch or offer, with a single message and an obvious call to action.",
    whoFor:
      "Businesses promoting a specific service, event or offer, and anyone who needs a focused page without building a full website.",
    benefits: [
      ["One clear message", "The page removes distractions so the offer and the action are easy to understand."],
      ["Quick to launch", "A tightly scoped page can move from brief to live faster than a full website."],
      ["Fast loading", "Lean pages and optimised images help visitors, especially on mobile, stay on the page."],
      ["Measurable", "We can set up analytics events so you can see what visitors do, if you want them."],
    ],
    features: [
      "Single-purpose layout and copy structure",
      "Enquiry form, call or WhatsApp call to action",
      "Mobile-first responsive design",
      "Search-friendly metadata and headings",
      "Analytics and event tracking on request",
      "Hosting and domain set-up",
    ],
    process: [
      ["Brief", "We agree the goal, audience and the single action you want visitors to take."],
      ["Design", "We layout the message, proof and call to action in order of importance."],
      ["Build", "We build and test the page across devices."],
      ["Launch", "We deploy it and, if needed, connect tracking."],
    ],
    faqs: [
      ["Landing page or full website?", "If you are promoting one thing, a landing page is usually enough. If you need several services, an about page and ongoing content, a business website is a better base. We can advise on which you need."],
      ["Can the landing page be part of my main website?", "Yes. We can build it as a page within your existing website or as a standalone page."],
      ["Do you write the copy?", "We help shape and edit it. We rely on you for the facts about your offer."],
    ],
    projectSlugs: ["willowfield-cricket-academy", "turfline-sports-arena", "marvel-showroom"],
    related: ["business-website-development", "website-redesign", "ecommerce-website-development"],
  },
];

export const getServicePage = (slug: string) => servicePages.find((s) => s.slug === slug);

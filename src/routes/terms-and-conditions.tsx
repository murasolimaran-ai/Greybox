import { createFileRoute } from "@tanstack/react-router";

import { LegalPage } from "@/components/legal-page";
import { SITE_URL } from "@/lib/seo";

const pageUrl = `${SITE_URL}/terms-and-conditions`;

export const Route = createFileRoute("/terms-and-conditions")({
  head: () => ({
    meta: [
      { title: "Terms and Conditions | Greybox" },
      { name: "description", content: "Terms and Conditions for using the Greybox website and working with Greybox for web design and development services." },
      { name: "robots", content: "index,follow" },
      { property: "og:title", content: "Terms and Conditions | Greybox" },
      { property: "og:description", content: "Terms and Conditions for Greybox." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: pageUrl },
      { property: "og:site_name", content: "Greybox" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Terms and Conditions | Greybox" },
      { name: "twitter:description", content: "Terms and Conditions for Greybox." },
    ],
    links: [{ rel: "canonical", href: pageUrl }],
  }),
  component: TermsAndConditions,
});

function TermsAndConditions() {
  return <LegalPage title="Terms and Conditions" introduction="These terms govern use of the Greybox website and interactions regarding Greybox web design and development services." sections={[
    { title: "1. Introduction", content: <p>By using this website or contacting Greybox about services, you agree to use the website responsibly and understand that project terms are agreed separately for each engagement.</p> },
    { title: "2. Website Use", content: <p>You may use this website for lawful purposes and to learn about Greybox or enquire about services. Do not interfere with the website’s operation or use it in a way that harms others.</p> },
    { title: "3. Services", content: <p>Greybox provides web design and development services according to individual project requirements and an agreed scope.</p> },
    { title: "4. Project Scope", content: <p>Project scope, deliverables, timelines, revisions, integrations, and other requirements should be agreed before work begins.</p> },
    { title: "5. Client Responsibilities", content: <p>Clients are responsible for providing accurate content, assets, approvals, credentials, and other required information where applicable.</p> },
    { title: "6. Intellectual Property", content: <p>Ownership and licensing of deliverables depend on the applicable project agreement. Third-party assets remain subject to their own licenses.</p> },
    { title: "7. Third-Party Services", content: <p>Projects may use third-party services, APIs, hosting, payment systems, fonts, plugins, or integrations where applicable. Those services may have their own terms.</p> },
    { title: "8. Payments", content: <p>Payment terms are agreed on a project-by-project basis.</p> },
    { title: "9. Changes and Cancellation", content: <p>Project changes or cancellation may be handled according to the applicable project agreement.</p> },
    { title: "10. Warranties and Availability", content: <p>Greybox makes reasonable efforts to maintain website availability and deliver agreed work, but uninterrupted availability cannot be guaranteed.</p> },
    { title: "11. Limitation of Liability", content: <p>Greybox’s responsibilities and any limitations are handled in the applicable project agreement. This website does not create guarantees beyond that agreement.</p> },
    { title: "12. External Links", content: <p>Greybox may link to external services and is not responsible for the content or policies of third-party websites.</p> },
    { title: "13. Changes to Terms", content: <p>Greybox may update these terms when necessary. The latest version will be published on this page.</p> },
  ]} />;
}

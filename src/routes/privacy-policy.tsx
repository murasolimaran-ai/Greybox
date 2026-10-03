import { createFileRoute } from "@tanstack/react-router";

import { LegalPage } from "@/components/legal-page";
import { SITE_URL } from "@/lib/seo";

const pageUrl = `${SITE_URL}/privacy-policy`;

export const Route = createFileRoute("/privacy-policy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy | Greybox" },
      {
        name: "description",
        content:
          "Privacy Policy for Greybox, a web design and development studio based in Chennai, India.",
      },
      { name: "robots", content: "index,follow" },
      { property: "og:title", content: "Privacy Policy | Greybox" },
      {
        property: "og:description",
        content: "Privacy Policy for Greybox.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: pageUrl },
      { property: "og:site_name", content: "Greybox" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Privacy Policy | Greybox" },
      {
        name: "twitter:description",
        content: "Privacy Policy for Greybox.",
      },
    ],
    links: [{ rel: "canonical", href: pageUrl }],
  }),

  component: PrivacyPolicy,
});

function PrivacyPolicy() {
  return (
    <LegalPage
      title="Privacy Policy"
      introduction="Greybox respects your privacy. This policy explains how information you share through this website is handled."
      sections={[
        {
          title: "1. Information We Collect",
          content: (
            <p>
              You may voluntarily provide information when you contact Greybox
              by email, phone, WhatsApp, or through a project enquiry. This can
              include your name, contact details, business information, and
              project requirements.
            </p>
          ),
        },
        {
          title: "2. How We Use Information",
          content: (
            <p>
              Information may be used to respond to enquiries, discuss project
              requirements, communicate about requested services, provide
              requested information, and improve the website or service
              experience where applicable.
            </p>
          ),
        },
        {
          title: "3. Information Sharing",
          content: (
            <p>
              Greybox does not sell personal information. Information may be
              shared with service providers only where reasonably necessary to
              operate the website or respond to a request.
            </p>
          ),
        },
        {
          title: "4. Cookies and Analytics",
          content: (
            <p>
              This website may use essential technologies required for its
              operation. Greybox does not state that a third-party analytics
              service is used unless one is added to the website.
            </p>
          ),
        },
        {
          title: "5. Data Security",
          content: (
            <p>
              Greybox uses reasonable measures to protect information. However,
              no method of transmission over the internet or electronic storage
              can be guaranteed completely secure.
            </p>
          ),
        },
        {
          title: "6. Data Retention",
          content: (
            <p>
              Information may be retained only as reasonably necessary for
              communication, project purposes, legal obligations, or legitimate
              business needs where applicable.
            </p>
          ),
        },
        {
          title: "7. Your Rights",
          content: (
            <p>
              You can contact Greybox to ask about personal information you
              have shared or to request correction or deletion where
              applicable.
            </p>
          ),
        },
        {
          title: "8. Third-Party Links",
          content: (
            <p>
              Links to external websites are governed by the privacy policies
              of those websites. Greybox is not responsible for their privacy
              practices.
            </p>
          ),
        },
        {
          title: "9. Children’s Privacy",
          content: (
            <p>
              This website is not intentionally directed toward children.
            </p>
          ),
        },
        {
          title: "10. Changes to This Policy",
          content: (
            <p>
              This Privacy Policy may be updated when Greybox’s practices
              change. The latest version will be published on this page.
            </p>
          ),
        },
      ]}
    />
  );
}
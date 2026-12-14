import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Check } from "lucide-react";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { CurveTop } from "@/components/curves";
import { primaryButton, ProjectCard } from "@/components/site-content";
import { SiteLayout } from "@/components/site-layout";
import { getProject } from "@/lib/projects";
import { breadcrumbSchema, seoHead, serviceSchema } from "@/lib/seo";
import { getServicePage, servicePages } from "@/lib/services-content";

export const Route = createFileRoute("/services_/$slug")({
  loader: ({ params }) => {
    const service = getServicePage(params.slug);
    if (!service) throw notFound();
    return { service };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { service } = loaderData;
    const path = `/services/${service.slug}`;
    return seoHead({
      title: service.seoTitle,
      description: service.seoDescription,
      path,
      jsonLd: [
        serviceSchema({ name: service.name, description: service.seoDescription, path }),
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Services", path: "/services" },
          { name: service.name, path },
        ]),
      ],
    });
  },
  component: ServicePage,
});

function ServicePage() {
  const { service } = Route.useLoaderData();
  const projects = service.projectSlugs.map(getProject).filter((p) => p !== undefined);
  const related = service.related
    .map((slug) => servicePages.find((s) => s.slug === slug))
    .filter((s) => s !== undefined);

  return (
    <SiteLayout>
      <section className="border-b border-border">
        <div className="page pb-14 pt-6 sm:pb-16 lg:pb-20">
          <Breadcrumbs
            items={[
              { name: "Home", to: "/" },
              { name: "Services", to: "/services" },
              { name: service.name },
            ]}
          />
          <h1 className="max-w-4xl text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
            {service.h1}
          </h1>
          <p className="mt-6 max-w-3xl text-[17px] leading-relaxed text-bone-2 sm:text-lg">
            {service.intro}
          </p>
          <p className="mt-4 max-w-3xl leading-relaxed text-bone-2">
            <span className="font-medium text-bone">Who it is for: </span>
            {service.whoFor}
          </p>
          <Link to="/contact" className={`${primaryButton} mt-8`}>
            Discuss your {service.name.toLowerCase()} project
          </Link>
        </div>
      </section>

      <section className="border-b border-border">
        <div className="page py-16 lg:py-20">
          <h2 className="text-[32px] font-semibold tracking-tight">Benefits</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:gap-6">
            {service.benefits.map(([title, text]) => (
              <article key={title} className="glass-panel p-6">
                <h3 className="text-xl font-semibold leading-snug">{title}</h3>
                <p className="mt-2 leading-relaxed text-bone-2">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-border bg-section">
        <div className="page grid gap-12 py-16 lg:grid-cols-2 lg:gap-16 lg:py-20">
          <div>
            <h2 className="text-[32px] font-semibold tracking-tight">What is included</h2>
            <ul className="mt-6 space-y-3">
              {service.features.map((feature) => (
                <li key={feature} className="flex gap-3 text-bone-2">
                  <Check
                    size={18}
                    strokeWidth={1.75}
                    aria-hidden
                    className="mt-[3px] shrink-0 text-cobalt"
                  />
                  {feature}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-[32px] font-semibold tracking-tight">How we work</h2>
            <ol className="mt-6 space-y-5">
              {service.process.map(([title, text], index) => (
                <li key={title}>
                  <h3 className="font-semibold">
                    <span className="mr-2 font-mono text-sm text-cobalt">0{index + 1}</span>
                    {title}
                  </h3>
                  <p className="mt-1 leading-relaxed text-bone-2">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section>
        <div className="page pb-20 pt-16 lg:pb-32 lg:pt-20">
          <h2 className="text-[32px] font-semibold tracking-tight">Sample projects</h2>
          <p className="mt-3 max-w-2xl text-bone-2">
            Examples of related sample builds from our portfolio.
          </p>
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {projects.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </div>
        </div>
      </section>

      <section className="relative border-b border-border bg-section">
        <CurveTop />
        <div className="page py-16 lg:py-20">
          <h2 className="text-[32px] font-semibold tracking-tight">Common questions</h2>
          <dl
            className={`mt-8 grid gap-5 lg:gap-6 ${service.faqs.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}
          >
            {service.faqs.map(([q, a]) => (
              <div key={q} className="glass-panel p-6">
                <dt className="text-lg font-medium leading-snug">{q}</dt>
                <dd className="mt-2 leading-relaxed text-bone-2">{a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="page pb-24 pt-16 lg:pb-36">
        <h2 className="text-2xl font-semibold tracking-tight">Related services</h2>
        <ul className="mt-5 flex flex-wrap gap-3">
          {related.map((s) => (
            <li key={s.slug}>
              <Link
                to="/services/$slug"
                params={{ slug: s.slug }}
                className="focus-ring inline-flex min-h-11 items-center rounded-full border border-border-strong px-5 text-[15px] transition-[color,background-color,border-color,box-shadow] duration-200 hover:border-cobalt/60 hover:text-cobalt"
              >
                {s.name}
              </Link>
            </li>
          ))}
          <li>
            <Link
              to="/blog"
              className="focus-ring inline-flex min-h-11 items-center rounded-full border border-border-strong px-5 text-[15px] transition-[color,background-color,border-color,box-shadow] duration-200 hover:border-cobalt/60 hover:text-cobalt"
            >
              Read our web development guides
            </Link>
          </li>
        </ul>
      </section>
    </SiteLayout>
  );
}

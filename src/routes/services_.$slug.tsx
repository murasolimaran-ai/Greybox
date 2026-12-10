import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowUpRight, Check } from "lucide-react";

import { Breadcrumbs } from "@/components/breadcrumbs";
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
      <section className="border-b border-bone/10">
        <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
          <Breadcrumbs
            items={[
              { name: "Home", to: "/" },
              { name: "Services", to: "/services" },
              { name: service.name },
            ]}
          />
          <h1 className="max-w-4xl text-balance text-4xl font-semibold leading-[1.02] tracking-tight sm:text-5xl">
            {service.h1}
          </h1>
          <p className="mt-6 max-w-3xl text-base leading-relaxed text-bone-2 sm:text-lg">
            {service.intro}
          </p>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-bone-2">
            <span className="font-medium text-bone">Who it is for: </span>
            {service.whoFor}
          </p>
          <Link
            to="/contact"
            className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-xl bg-cobalt px-5 font-medium text-ink transition hover:bg-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
          >
            Discuss your {service.name.toLowerCase()} project
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>

      <section className="border-b border-bone/10">
        <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-semibold tracking-tight">Benefits</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {service.benefits.map(([title, text]) => (
              <article key={title} className="glass-panel rounded-xl p-6">
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-2 leading-relaxed text-bone-2">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-bone/10">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">What is included</h2>
            <ul className="mt-6 space-y-3">
              {service.features.map((feature) => (
                <li key={feature} className="flex gap-3 text-bone-2">
                  <Check size={18} className="mt-0.5 shrink-0 text-cobalt" />
                  {feature}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">How we work</h2>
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

      <section className="border-b border-bone/10">
        <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-semibold tracking-tight">Sample projects</h2>
          <p className="mt-3 max-w-2xl text-bone-2">
            Examples of related sample builds from our portfolio.
          </p>
          <ul className="mt-8 grid gap-5 sm:grid-cols-3">
            {projects.map((project) => (
              <li key={project.slug} className="glass-panel rounded-xl p-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-cobalt">
                  {project.category}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-bone-2">{project.description}</p>
                <Link
                  to="/projects/$slug"
                  params={{ slug: project.slug }}
                  className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium transition hover:text-cobalt"
                >
                  View {project.category} sample project <ArrowUpRight size={15} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-b border-bone/10">
        <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-semibold tracking-tight">Common questions</h2>
          <dl className="mt-8 max-w-3xl divide-y divide-bone/10 border-y border-bone/10">
            {service.faqs.map(([q, a]) => (
              <div key={q} className="py-5">
                <dt className="font-medium">{q}</dt>
                <dd className="mt-2 leading-relaxed text-bone-2">{a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-semibold tracking-tight">Related services</h2>
        <ul className="mt-5 flex flex-wrap gap-3">
          {related.map((s) => (
            <li key={s.slug}>
              <Link
                to="/services/$slug"
                params={{ slug: s.slug }}
                className="inline-flex min-h-11 items-center rounded-xl border border-bone/15 px-4 text-sm transition hover:border-cobalt hover:text-cobalt"
              >
                {s.name}
              </Link>
            </li>
          ))}
          <li>
            <Link
              to="/blog"
              className="inline-flex min-h-11 items-center rounded-xl border border-bone/15 px-4 text-sm transition hover:border-cobalt hover:text-cobalt"
            >
              Read our web development guides
            </Link>
          </li>
        </ul>
      </section>
    </SiteLayout>
  );
}

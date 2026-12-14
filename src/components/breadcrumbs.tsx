import { Link } from "@tanstack/react-router";

export type Crumb = { name: string; to?: string };

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-x-2">
        {items.map((item, index) => (
          <li key={item.name} className="flex items-center gap-2">
            {item.to ? (
              <Link
                to={item.to}
                className="focus-ring inline-flex min-h-11 items-center rounded transition-colors hover:text-cobalt"
              >
                {item.name}
              </Link>
            ) : (
              <span aria-current="page" className="text-bone">
                {item.name}
              </span>
            )}
            {index < items.length - 1 && <span aria-hidden="true">/</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

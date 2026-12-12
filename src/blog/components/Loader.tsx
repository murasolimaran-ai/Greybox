/** Every loading state of the public blog uses these, so they look the same. */

export function InlineLoader({ label = "Loading" }: { label?: string }) {
  return (
    <span className="gb-inline-loader" role="status">
      <span className="gb-ring gb-ring-small" aria-hidden />
      <span className="gb-hidden">{label}</span>
    </span>
  );
}

/** Spinner with the logo. `full` fills the page; `float` sits over a skeleton. */
export function PageLoader({
  variant = "block",
  label = "Loading GreyBox Blog...",
}: {
  variant?: "block" | "full" | "float";
  label?: string;
}) {
  return (
    <div className="gb-loader" data-variant={variant} role="status">
      <span className="gb-spin">
        <span className="gb-ring" aria-hidden />
        <img src="/greybox-logo-192.png" alt="" width="24" height="24" />
      </span>
      <span>{label}</span>
    </div>
  );
}

export function CardSkeletons({ count = 6 }: { count?: number }) {
  return (
    <div className="gb-grid gb-skeleton" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="gb-card">
          <i className="gb-bone gb-bone-image" />
          <span className="gb-card-body">
            <i className="gb-bone" />
            <i className="gb-bone gb-bone-short" />
          </span>
        </div>
      ))}
    </div>
  );
}

export function ArticleSkeleton() {
  return (
    <div className="gb-reading gb-skeleton" aria-hidden>
      <i className="gb-bone gb-bone-title" />
      <i className="gb-bone gb-bone-short" />
      <i className="gb-bone gb-bone-image" />
      {[0, 1, 2, 3, 4].map((i) => (
        <i key={i} className="gb-bone" />
      ))}
    </div>
  );
}

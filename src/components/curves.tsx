import { useId } from "react";

/** Still blue curves. They are decoration only, so screen readers skip them. */

const edges = [
  "M0 84C260 10 560 10 820 62S1260 112 1440 34",
  "M0 30C220 110 520 112 800 62S1230 6 1440 78",
] as const;

/** A line that is brightest in the middle and gone at both ends. */
function FadingLine({ id }: { id: string }) {
  return (
    <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stopColor="var(--cobalt)" stopOpacity="0" />
      <stop offset="0.5" stopColor="var(--cobalt)" stopOpacity="0.9" />
      <stop offset="1" stopColor="var(--cobalt)" stopOpacity="0" />
    </linearGradient>
  );
}

/**
 * The curved top edge of a section. Put it first inside a `relative` section: it rises over the
 * empty space at the end of the section above, so it moves nothing.
 */
export function CurveTop({
  variant = 0,
  fill = "var(--section)",
}: {
  variant?: 0 | 1;
  /** The colour of the section it belongs to. */
  fill?: string;
}) {
  const id = useId();
  const edge = edges[variant];
  return (
    <svg
      data-curve
      aria-hidden="true"
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 bottom-full -mb-px block h-10 w-full sm:h-16 lg:h-22"
    >
      <defs>
        <FadingLine id={`${id}line`} />
        <linearGradient id={`${id}light`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--cobalt)" stopOpacity="0.16" />
          <stop offset="1" stopColor="var(--cobalt)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${edge}V120H0Z`} style={{ fill }} />
      <path d={`${edge}V120H0Z`} fill={`url(#${id}light)`} />
      <path
        d={edge}
        fill="none"
        stroke={`url(#${id}line)`}
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** The line behind a page title: low under the text, rising in the empty space on the right. */
export function HeroCurve() {
  const id = useId();
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -right-[10%] -top-1/2 h-[170%] w-[55%] bg-[radial-gradient(closest-side,rgb(61_139_255/16%),transparent)]" />
      <svg
        data-hero-curve
        viewBox="0 0 1440 400"
        preserveAspectRatio="none"
        className="absolute inset-0 hidden size-full lg:block"
      >
        <defs>
          <linearGradient id={`${id}line`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0.1" stopColor="var(--cobalt)" stopOpacity="0" />
            <stop offset="0.72" stopColor="var(--cobalt)" stopOpacity="1" />
            <stop offset="1" stopColor="var(--cobalt)" stopOpacity="0.35" />
          </linearGradient>
          <linearGradient id={`${id}light`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0.45" stopColor="var(--cobalt)" stopOpacity="0" />
            <stop offset="1" stopColor="var(--cobalt)" stopOpacity="0.13" />
          </linearGradient>
        </defs>
        <path d="M0 368C380 394 760 392 980 352S1270 60 1440 44V400H0Z" fill={`url(#${id}light)`} />
        <path
          d="M0 368C380 394 760 392 980 352S1270 60 1440 44"
          fill="none"
          stroke={`url(#${id}line)`}
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}

/** Large quiet curves and a soft light behind the footer. */
export function FooterShapes() {
  const id = useId();
  return (
    <div
      data-footer-shapes
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div className="absolute -right-[12%] top-0 h-[120%] w-[60%] bg-[radial-gradient(closest-side,rgb(61_139_255/14%),transparent)]" />
      <svg
        viewBox="0 0 1440 560"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-72 w-full sm:h-full"
        fill="none"
      >
        <defs>
          <linearGradient id={`${id}line`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="var(--cobalt)" stopOpacity="0.04" />
            <stop offset="0.75" stopColor="var(--cobalt)" stopOpacity="0.4" />
            <stop offset="1" stopColor="var(--cobalt)" stopOpacity="0.08" />
          </linearGradient>
        </defs>
        {[
          "M0 520C360 560 640 420 900 330S1280 80 1440 120",
          "M0 560C420 590 720 470 980 380S1320 160 1440 210",
          "M180 560C560 580 840 520 1080 440S1360 260 1440 300",
        ].map((d) => (
          <path
            key={d}
            d={d}
            stroke={`url(#${id}line)`}
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
    </div>
  );
}

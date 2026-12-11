import { useEffect, useRef, type ReactNode } from "react";

import { errorText } from "./api";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <label className="ga-field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="ga-head">
      <h1>{title}</h1>
      <div className="ga-actions">{children}</div>
    </div>
  );
}

export function ErrorBox({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <p className="ga-alert" role="alert">
      {typeof error === "string" ? error : errorText(error)}
    </p>
  );
}

/** Loading and error states for a query; renders children once data exists. */
export function Load<T>({
  query,
  children,
}: {
  query: { data: T | undefined; error: unknown; isPending: boolean };
  children: (data: T) => ReactNode;
}) {
  if (query.error) return <ErrorBox error={query.error} />;
  if (query.isPending || query.data === undefined) return <p className="ga-muted">Loading…</p>;
  return <>{children(query.data)}</>;
}

export const Status = ({ status }: { status: string }) => (
  <span className="ga-badge" data-status={status}>
    {status}
  </span>
);

export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog ref={ref} className="ga-dialog" onClose={onClose} aria-label={title}>
      <div className="ga-head">
        <h2 style={{ fontWeight: 700, fontSize: "1.1rem" }}>{title}</h2>
        <button type="button" className="ga-btn ga-small" onClick={onClose}>
          Close
        </button>
      </div>
      {children}
    </dialog>
  );
}

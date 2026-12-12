import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { errorText } from "./api";

export const Required = () => (
  <span className="ga-req" aria-hidden="true">
    {" *"}
  </span>
);

export const RequiredNote = () => (
  <p className="ga-muted ga-required-note">
    <span className="ga-req">*</span> Required fields must be completed before continuing.
  </p>
);

/**
 * A labelled control. With `name` the first child is the control: it gets the
 * label, hint and message for screen readers, and can be focused by that name.
 */
export function Field({
  label,
  hint,
  children,
  name,
  required = false,
  error,
  warning,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  name?: string;
  required?: boolean;
  error?: string | undefined;
  warning?: string | undefined;
}) {
  const id = useId();
  const note = error || warning;
  const [control, ...rest] = Children.toArray(children);
  const described = [hint && `${id}-hint`, note && `${id}-note`].filter(Boolean).join(" ");
  return (
    <label className="ga-field" data-field={name}>
      <span id={`${id}-label`}>
        {label}
        {required && <Required />}
      </span>
      {name && isValidElement<Record<string, unknown>>(control)
        ? cloneElement(control, {
            "aria-labelledby": `${id}-label`,
            "aria-describedby": described || undefined,
            "aria-required": required || undefined,
            "aria-invalid": Boolean(error),
          })
        : control}
      {rest}
      {hint && <small id={`${id}-hint`}>{hint}</small>}
      {note && (
        <small id={`${id}-note`} className={error ? "ga-error" : "ga-caution"}>
          {note}
        </small>
      )}
    </label>
  );
}

/** Puts the cursor in the first of these fields that is on screen. */
export function focusField(names: string[]) {
  for (const name of names) {
    const field = document.querySelector<HTMLElement>(`[data-field="${name}"]`);
    if (!field) continue;
    const control = field.querySelector<HTMLElement>("input, select, textarea, button, a");
    (control ?? field).focus();
    field.scrollIntoView({ block: "center" });
    return;
  }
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

/** Grey blocks in the shape of a page, so the frame never looks empty while data arrives. */
export function Skeleton() {
  return (
    <div className="ga-skel" role="status">
      <span className="ga-sr">Loading…</span>
      <i style={{ width: "38%", height: 28 }} />
      <i />
      <i />
      <i style={{ width: "72%" }} />
    </div>
  );
}

/** Loading and error states for a query; renders children once data exists. */
export function Load<T>({
  query,
  children,
}: {
  query: { data: T | undefined; error: unknown; isPending: boolean; refetch?: () => unknown };
  children: (data: T) => ReactNode;
}) {
  if (query.data !== undefined && !query.error) return <>{children(query.data)}</>;
  if (query.error) {
    return (
      <>
        <ErrorBox error={query.error} />
        {query.refetch && (
          <button type="button" className="ga-btn" onClick={() => void query.refetch?.()}>
            Try again
          </button>
        )}
      </>
    );
  }
  return <Skeleton />;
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

export function Pager({
  page,
  size,
  total,
  onPage,
}: {
  page: number;
  size: number;
  total: number;
  onPage: (page: number) => void;
}) {
  if (total <= size) return null;
  return (
    <div className="ga-actions" style={{ marginTop: 12 }}>
      <button
        type="button"
        className="ga-btn"
        disabled={page === 1}
        onClick={() => onPage(page - 1)}
      >
        Previous
      </button>
      <span className="ga-muted">
        Page {page} of {Math.ceil(total / size)}
      </span>
      <button
        type="button"
        className="ga-btn"
        disabled={page * size >= total}
        onClick={() => onPage(page + 1)}
      >
        Next
      </button>
    </div>
  );
}

/** Three-dot menu. Closes on choosing, on Escape and on a click outside. */
export function Menu({
  label,
  items,
}: {
  label: string;
  items: { label: string; onSelect: () => void; disabled?: boolean; danger?: boolean }[];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div className="ga-menu-wrap" ref={ref}>
      <button
        type="button"
        className="ga-btn ga-small"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        ⋮
      </button>
      {open && (
        <div className="ga-pop" role="menu">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className={item.danger ? "ga-danger" : undefined}
              disabled={item.disabled}
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

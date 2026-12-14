import { useLocation } from "@tanstack/react-router";
import { Check, LoaderCircle, MessageCircle, Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

import { whatsappLink } from "@/lib/contact";
import { sendEnquiry } from "./enquiry.functions";
import { enquirySource } from "./source";
import { checkEnquiry, LIMITS, type EnquiryErrors, type EnquiryFields } from "./validate";

const input =
  "w-full rounded-lg border bg-ink px-4 text-base text-bone outline-none transition-colors placeholder:text-muted focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/40";

const read = (form: HTMLFormElement): EnquiryFields => {
  const data = new FormData(form);
  const text = (name: string) => String(data.get(name) ?? "");
  return {
    name: text("name"),
    phone: text("phone"),
    email: text("email"),
    message: text("message"),
  };
};

export function EnquiryForm() {
  const path = useLocation({ select: (location) => location.pathname });
  const [errors, setErrors] = useState<EnquiryErrors>({});
  const [failure, setFailure] = useState("");
  const [state, setState] = useState<"ready" | "sending" | "sent">("ready");
  const [whatsapp, setWhatsapp] = useState(whatsappLink());
  const sending = useRef(false);
  const done = useRef<HTMLDivElement>(null);
  // Until the page is interactive, sending would only reload it and lose the text.
  const [loaded, setLoaded] = useState(false);
  useEffect(() => setLoaded(true), []);

  useEffect(() => {
    if (state === "sent") done.current?.focus();
  }, [state]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // A ref, because a fast second click comes before the button is drawn as disabled.
    if (sending.current) return;
    const form = event.currentTarget;
    const { fields, errors: found, ok } = checkEnquiry(read(form));
    setErrors(found);
    setFailure("");
    if (!ok) {
      const order = ["name", "phone", "email", "message"] as const;
      const first = order.find((key) => found[key] || (key === "phone" && found.contact));
      if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    sending.current = true;
    setState("sending");
    try {
      const website = String(new FormData(form).get("website") ?? "");
      const result = await sendEnquiry({
        data: { ...fields, website, source: enquirySource(path) },
      });
      if (result.ok) return setState("sent");
      setFailure(result.message);
    } catch {
      setFailure("Your message was not sent. Check your internet and try again.");
    } finally {
      sending.current = false;
    }
    // The typed text stays in the form and is also ready to send on WhatsApp.
    setWhatsapp(whatsappLink(`Hello Greybox, I am ${fields.name}. ${fields.message}`));
    setState("ready");
  };

  /** After a first try, errors go away as soon as they are fixed. */
  const recheck = (event: FormEvent<HTMLFormElement>) => {
    if (Object.keys(errors).length) setErrors(checkEnquiry(read(event.currentTarget)).errors);
  };

  if (state === "sent") {
    return (
      <div
        ref={done}
        tabIndex={-1}
        role="status"
        className="flex min-h-[420px] flex-col items-start justify-center outline-none"
      >
        <span className="grid size-12 place-items-center rounded-full border border-cobalt/30 bg-cobalt/10 text-cobalt">
          <Check size={22} strokeWidth={1.75} aria-hidden />
        </span>
        <h3 className="mt-6 text-2xl font-semibold tracking-tight">We have your message</h3>
        <p className="mt-3 max-w-sm leading-relaxed text-bone-2">
          Rokith or Murasolimaran will reply to you directly. If it is urgent, message us on
          WhatsApp at any time.
        </p>
        <button
          type="button"
          onClick={() => setState("ready")}
          className="focus-ring mt-6 min-h-11 font-medium text-cobalt underline underline-offset-4"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} onInput={recheck} noValidate className="grid gap-5">
      <Field id="name" label="Your name" error={errors.name}>
        {(a11y) => (
          <input
            {...a11y}
            name="name"
            autoComplete="name"
            maxLength={LIMITS.name}
            className={`${input} h-12 ${errors.name ? "border-danger" : "border-border-strong"}`}
          />
        )}
      </Field>

      <fieldset aria-describedby="contact-note">
        <legend className="sr-only">How can we reply?</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="phone" label="Mobile number" error={errors.phone} also="contact-note">
            {(a11y) => (
              <input
                {...a11y}
                name="phone"
                type="tel"
                autoComplete="tel"
                maxLength={LIMITS.phone}
                className={`${input} h-12 ${errors.phone || errors.contact ? "border-danger" : "border-border-strong"}`}
              />
            )}
          </Field>
          <Field id="email" label="Email" error={errors.email} also="contact-note">
            {(a11y) => (
              <input
                {...a11y}
                name="email"
                type="email"
                autoComplete="email"
                maxLength={LIMITS.email}
                className={`${input} h-12 ${errors.email || errors.contact ? "border-danger" : "border-border-strong"}`}
              />
            )}
          </Field>
        </div>
        <p
          id="contact-note"
          className={`mt-2 text-sm ${errors.contact ? "text-danger" : "text-muted"}`}
        >
          {errors.contact ?? "Fill in one of these, or both"}
        </p>
      </fieldset>

      <Field id="message" label="What do you need?" error={errors.message}>
        {(a11y) => (
          <textarea
            {...a11y}
            name="message"
            rows={5}
            maxLength={LIMITS.message}
            placeholder="For example: a website for my shop, with online orders"
            className={`${input} resize-y py-3 leading-relaxed ${errors.message ? "border-danger" : "border-border-strong"}`}
          />
        )}
      </Field>

      <div hidden>
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden />
      </div>

      <div>
        <div role="alert">
          {failure && (
            <div className="mb-5 rounded-lg border border-danger/30 bg-danger/5 p-4">
              <p className="text-danger">{failure}</p>
              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                className="focus-ring mt-2 inline-flex min-h-11 items-center gap-2 font-medium underline underline-offset-4"
              >
                <MessageCircle size={18} strokeWidth={1.5} aria-hidden /> Send it on WhatsApp
              </a>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={!loaded || state === "sending"}
          aria-busy={state === "sending"}
          className="focus-ring inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-cobalt px-6 font-medium text-ink transition-[color,background-color,border-color,box-shadow] duration-200 hover:bg-accent-hover hover:shadow-[0_8px_26px_-8px_rgb(61_139_255/65%)] disabled:opacity-70"
        >
          {state === "sending" ? (
            <>
              <LoaderCircle size={18} strokeWidth={2} aria-hidden className="animate-spin" />
              Sending…
            </>
          ) : (
            <>
              Send project enquiry <Send size={16} strokeWidth={1.75} aria-hidden />
            </>
          )}
        </button>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  error,
  also,
  children,
}: {
  id: string;
  label: string;
  error: string | undefined;
  also?: string;
  children: (a11y: {
    id: string;
    "aria-invalid": boolean;
    "aria-describedby": string | undefined;
  }) => ReactNode;
}) {
  const field = `enquiry-${id}`;
  const described = [error && `${field}-error`, also].filter(Boolean).join(" ");
  return (
    <div>
      <label htmlFor={field} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      {children({
        id: field,
        "aria-invalid": Boolean(error),
        "aria-describedby": described || undefined,
      })}
      {error && (
        <p id={`${field}-error`} className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

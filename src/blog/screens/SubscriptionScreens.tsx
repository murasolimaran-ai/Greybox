/** The pages behind the private links in each newsletter. */
import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { BlogLayout } from "@/blog/layouts/BlogLayout";
import { changeSubscription, type Subscription } from "@/blog/server/public.functions";

type Found = NonNullable<Subscription>;

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <BlogLayout lang="en">
      <div className="gb-reading">
        <h1 className="gb-h1">{title}</h1>
        {children}
        <p style={{ marginTop: 28 }}>
          <Link to="/blog" className="gb-link">
            Back to the blog
          </Link>
        </p>
      </div>
    </BlogLayout>
  );
}

const BadLink = () => (
  <Shell title="This link does not work">
    <p className="gb-lead">It may belong to a test email, or the subscription no longer exists.</p>
  </Shell>
);

export function UnsubscribeScreen({ token, data }: { token: string; data: Subscription }) {
  const [state, setState] = useState<"ready" | "busy" | "done" | "failed">("ready");
  if (!data) return <BadLink />;
  const done = state === "done" || data.status !== "active";

  return (
    <Shell title={done ? "You are unsubscribed" : "Unsubscribe"}>
      {done ? (
        <p className="gb-lead">{data.email} will not receive more newsletters.</p>
      ) : (
        <>
          <p className="gb-lead">Stop sending GreyBox Blog newsletters to {data.email}?</p>
          <button
            type="button"
            className="gb-button gb-button-primary"
            style={{ marginTop: 18 }}
            disabled={state === "busy"}
            onClick={async () => {
              setState("busy");
              const ok = await changeSubscription({ data: { action: "unsubscribe", token } });
              setState(ok ? "done" : "failed");
            }}
          >
            Yes, unsubscribe me
          </button>
          {state === "failed" && <p role="alert">That did not work. Please try again.</p>}
        </>
      )}
    </Shell>
  );
}

function PreferenceForm({ token, data }: { token: string; data: Found }) {
  const [form, setForm] = useState({
    preference: data.preference,
    language: data.language,
    bothMode: data.bothMode,
  });
  const [message, setMessage] = useState("");

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const ok = await changeSubscription({ data: { action: "update", token, ...form } });
    setMessage(ok ? "Saved." : "That did not work. Please try again.");
  };

  const radio = (
    name: string,
    value: string,
    current: string,
    label: string,
    change: () => void,
  ) => (
    <label>
      <input type="radio" name={name} value={value} checked={current === value} onChange={change} />
      {label}
    </label>
  );
  const pick = (patch: Partial<typeof form>) => setForm({ ...form, ...patch });

  return (
    <form onSubmit={save} style={{ marginTop: 20 }}>
      <fieldset className="gb-choices">
        <legend className="gb-h2">Language</legend>
        {radio("preference", "en", form.preference, "English", () => pick({ preference: "en" }))}
        {radio("preference", "tl", form.preference, "Tanglish", () => pick({ preference: "tl" }))}
        {radio("preference", "both", form.preference, "Both languages", () =>
          pick({ preference: "both" }),
        )}
      </fieldset>
      {form.preference === "both" && (
        <fieldset className="gb-choices">
          <legend className="gb-h2">When an article has both versions</legend>
          {radio("mode", "preferred", form.bothMode, "Send one email", () =>
            pick({ bothMode: "preferred" }),
          )}
          {radio("mode", "all", form.bothMode, "Send both versions", () =>
            pick({ bothMode: "all" }),
          )}
          {form.bothMode === "preferred" && (
            <>
              {radio("lang", "en", form.language, "…in English", () => pick({ language: "en" }))}
              {radio("lang", "tl", form.language, "…in Tanglish", () => pick({ language: "tl" }))}
            </>
          )}
        </fieldset>
      )}
      <button className="gb-button gb-button-primary">Save preferences</button>
      <p role="status" style={{ marginTop: 8 }}>
        {message}
      </p>
    </form>
  );
}

export function PreferencesScreen({ token, data }: { token: string; data: Subscription }) {
  if (!data) return <BadLink />;
  return (
    <Shell title="Email preferences">
      <p className="gb-lead">{data.email}</p>
      {data.status === "active" ? (
        <>
          <PreferenceForm token={token} data={data} />
          <Link to="/blog/unsubscribe/$token" params={{ token }} className="gb-link">
            Unsubscribe instead
          </Link>
        </>
      ) : (
        <p className="gb-lead">
          This address is not subscribed. You can subscribe again with the form on the blog.
        </p>
      )}
    </Shell>
  );
}

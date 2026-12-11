import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { callAdmin, errorText, useAdmin } from "@/admin/components/api";
import { Field, Load } from "@/admin/components/ui";

type Settings = {
  autoPublish: boolean;
  firstBatch: number;
  batchSize: number;
  intervalHours: number;
  dailyLimit: number;
  monthlyLimit: number;
};

const FIELDS = [
  ["firstBatch", "First batch"],
  ["batchSize", "Following batches"],
  ["intervalHours", "Hours between batches"],
  ["dailyLimit", "Emails per day (your Resend plan)"],
  ["monthlyLimit", "Emails per month (your Resend plan)"],
] as const;

function Form({ initial }: { initial: Settings }) {
  const [form, setForm] = useState(initial);
  const [message, setMessage] = useState("");
  const client = useQueryClient();

  const save = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await callAdmin("admin_save_newsletter_settings", { p: form });
      setMessage("Saved");
      await client.invalidateQueries({ queryKey: ["admin", "admin_newsletter_settings"] });
    } catch (e) {
      setMessage(errorText(e));
    }
  };

  return (
    <form onSubmit={save}>
      <label className="ga-check">
        <input
          type="checkbox"
          checked={form.autoPublish}
          onChange={(e) => setForm({ ...form, autoPublish: e.target.checked })}
        />
        Email subscribers automatically when a new article is first published
      </label>
      <div className="ga-two">
        {FIELDS.map(([key, label]) => (
          <Field key={key} label={label}>
            <input
              className="ga-input"
              type="number"
              min={1}
              required
              value={form[key] || ""}
              onChange={(e) => setForm({ ...form, [key]: Math.floor(+e.target.value) })}
            />
          </Field>
        ))}
      </div>
      <button className="ga-btn">Save newsletter settings</button>{" "}
      <span role="status" className="ga-muted">
        {message}
      </span>
    </form>
  );
}

export function NewsletterSettings() {
  const query = useAdmin<Settings>("admin_newsletter_settings");
  return (
    <section className="ga-card">
      <h2>Newsletter</h2>
      <Load query={query}>{(settings) => <Form initial={settings} />}</Load>
    </section>
  );
}

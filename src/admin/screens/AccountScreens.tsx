import { useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { callAdmin, useAdmin } from "@/admin/components/api";
import { Field, Load, PageHead } from "@/admin/components/ui";
import { MediaPicker } from "@/admin/media/MediaPicker";
import { browserClient } from "@/admin/media/storage";
import { changePassword, logoutAdmin } from "@/admin/server/auth.functions";
import { mediaUrl } from "@/blog/utils/media";
import { NewsletterSettings } from "./NewsletterSettings";
import { useSubmit } from "./OtherScreens";

type Profile = {
  name: string;
  userId: string;
  mobile: string;
  bio: string;
  photoPath: string | null;
};

function ProfileForm({ initial }: { initial: Profile }) {
  const [form, setForm] = useState(initial);
  const [picking, setPicking] = useState(false);
  const { busy, submit, note } = useSubmit();
  const set = (patch: Partial<Profile>) => setForm((f) => ({ ...f, ...patch }));

  return (
    <form
      className="ga-card"
      onSubmit={submit(async () => {
        await callAdmin("admin_save_profile", { p: form });
        return "Profile saved.";
      })}
    >
      <h2>Author details</h2>
      {note}
      <div className="ga-actions" style={{ marginBottom: 14 }}>
        {form.photoPath && (
          <img
            src={mediaUrl(form.photoPath)}
            alt=""
            width="56"
            height="56"
            style={{ borderRadius: "50%" }}
          />
        )}
        <button type="button" className="ga-btn" onClick={() => setPicking(true)}>
          {form.photoPath ? "Change photo" : "Add photo"}
        </button>
        <span className="ga-muted">User ID: {form.userId}</span>
      </div>
      <div className="ga-two">
        <Field label="Name">
          <input
            className="ga-input"
            required
            maxLength={80}
            value={form.name}
            onChange={(e) => set({ name: e.target.value })}
          />
        </Field>
        <Field label="Mobile number" hint="Never shown to readers">
          <input
            className="ga-input"
            required
            type="tel"
            value={form.mobile}
            onChange={(e) => set({ mobile: e.target.value.replace(/[^+0-9]/g, "") })}
          />
        </Field>
      </div>
      <Field label="Short bio" hint="Shown on the blog">
        <textarea
          className="ga-input"
          maxLength={500}
          value={form.bio}
          onChange={(e) => set({ bio: e.target.value })}
        />
      </Field>
      <button className="ga-btn ga-primary" disabled={busy}>
        Save profile
      </button>
      {picking && (
        <MediaPicker
          title="Author photo"
          onClose={() => setPicking(false)}
          onPick={(asset) => {
            set({ photoPath: asset.variants[0]?.path ?? asset.path });
            setPicking(false);
          }}
        />
      )}
    </form>
  );
}

function PasswordForm() {
  const [values, setValues] = useState({ current: "", password: "", confirm: "" });
  const { busy, submit, note } = useSubmit();
  const field = (key: keyof typeof values, label: string, complete: string) => (
    <Field label={label}>
      <input
        className="ga-input"
        type="password"
        autoComplete={complete}
        required
        value={values[key]}
        onChange={(e) => setValues({ ...values, [key]: e.target.value })}
      />
    </Field>
  );
  return (
    <form
      className="ga-card"
      onSubmit={submit(async () => {
        if (values.password !== values.confirm) throw new Error("The new passwords do not match.");
        const result = await changePassword({
          data: { current: values.current, password: values.password },
        });
        if (!result.ok) throw new Error(result.message);
        setValues({ current: "", password: "", confirm: "" });
        return "Password changed.";
      })}
    >
      <h2>Change password</h2>
      {note}
      {field("current", "Current password", "current-password")}
      {field("password", "New password", "new-password")}
      {field("confirm", "Confirm new password", "new-password")}
      <button className="ga-btn" disabled={busy}>
        Change password
      </button>
    </form>
  );
}

export function ProfileScreen() {
  const query = useAdmin<Profile>("admin_me");
  return (
    <>
      <PageHead title="Profile" />
      <Load query={query}>{(profile) => <ProfileForm initial={profile} />}</Load>
      <PasswordForm />
    </>
  );
}

type Settings = {
  general: { featuredPostId?: string; about?: string };
  ads: { config: AdConfig } | null;
  featuredOptions: { groupId: string; title: string }[];
};

type AdConfig = {
  publisherId?: string;
  adUnitId?: string;
  autoAds?: boolean;
  placements?: string[];
  excludedPaths?: string;
  languages?: string[];
};

function SettingsForm({ initial }: { initial: Settings }) {
  const [general, setGeneral] = useState(initial.general);
  const [ads, setAds] = useState<AdConfig>(initial.ads?.config ?? {});
  const { busy, submit, note } = useSubmit();

  const toggle = (key: "placements" | "languages", value: string, on: boolean) =>
    setAds({
      ...ads,
      [key]: on ? [...(ads[key] ?? []), value] : (ads[key] ?? []).filter((v) => v !== value),
    });
  const checks = (key: "placements" | "languages", options: [string, string][]) =>
    options.map(([value, label]) => (
      <label key={value} className="ga-check">
        <input
          type="checkbox"
          checked={ads[key]?.includes(value) ?? false}
          onChange={(e) => toggle(key, value, e.target.checked)}
        />
        {label}
      </label>
    ));

  return (
    <form
      onSubmit={submit(async () => {
        await callAdmin("admin_save_settings", { p: { general, adConfig: ads } });
        return "Settings saved.";
      })}
    >
      {note}
      <section className="ga-card">
        <h2>Blog</h2>
        <Field label="Featured article" hint="Leave on “Latest” to feature the newest article">
          <select
            className="ga-input"
            value={general.featuredPostId ?? ""}
            onChange={(e) => setGeneral({ ...general, featuredPostId: e.target.value })}
          >
            <option value="">Latest</option>
            {initial.featuredOptions.map((o) => (
              <option key={o.groupId} value={o.groupId}>
                {o.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="About page text">
          <textarea
            className="ga-input"
            maxLength={3000}
            value={general.about ?? ""}
            onChange={(e) => setGeneral({ ...general, about: e.target.value })}
          />
        </Field>
      </section>
      <section className="ga-card">
        <h2>Advertising (future)</h2>
        <p className="ga-info">
          Ads are disabled. These values are only stored for later; no ad script is loaded anywhere.
        </p>
        <div className="ga-two">
          <Field label="Publisher ID">
            <input
              className="ga-input"
              value={ads.publisherId ?? ""}
              onChange={(e) => setAds({ ...ads, publisherId: e.target.value })}
            />
          </Field>
          <Field label="Ad unit ID">
            <input
              className="ga-input"
              value={ads.adUnitId ?? ""}
              onChange={(e) => setAds({ ...ads, adUnitId: e.target.value })}
            />
          </Field>
        </div>
        <label className="ga-check">
          <input
            type="checkbox"
            checked={ads.autoAds ?? false}
            onChange={(e) => setAds({ ...ads, autoAds: e.target.checked })}
          />
          Auto Ads
        </label>
        <p style={{ fontWeight: 600 }}>Manual placements</p>
        {checks("placements", [
          ["top", "Article top"],
          ["middle", "Article middle"],
          ["bottom", "Article bottom"],
          ["sidebar", "Sidebar"],
        ])}
        <p style={{ fontWeight: 600 }}>Languages</p>
        {checks("languages", [
          ["en", "English"],
          ["tl", "Tanglish"],
        ])}
        <Field label="Excluded pages" hint="One path per line">
          <textarea
            className="ga-input"
            value={ads.excludedPaths ?? ""}
            onChange={(e) => setAds({ ...ads, excludedPaths: e.target.value })}
          />
        </Field>
      </section>
      <button className="ga-btn ga-primary" disabled={busy} style={{ marginBottom: 16 }}>
        Save settings
      </button>
    </form>
  );
}

/** Authenticator app (TOTP) as an optional second step at login. */
function TwoFactor() {
  const [factorId, setFactorId] = useState<string | null>(null);
  const [enroll, setEnroll] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [code, setCode] = useState("");
  const { busy, submit, note } = useSubmit();

  const refresh = async () => {
    const { data } = await browserClient().auth.mfa.listFactors();
    setFactorId(data?.totp[0]?.id ?? null);
  };
  useEffect(() => {
    void refresh();
  }, []);

  const mfa = () => browserClient().auth.mfa;

  return (
    <section className="ga-card">
      <h2>Two-factor login: {factorId ? "on" : "off"}</h2>
      {note}
      {factorId ? (
        <button
          type="button"
          className="ga-btn ga-danger"
          disabled={busy}
          onClick={() =>
            void submit(async () => {
              const { error } = await mfa().unenroll({ factorId });
              if (error) throw error;
              await refresh();
              return "Two-factor login is off.";
            })()
          }
        >
          Turn off
        </button>
      ) : enroll ? (
        <form
          onSubmit={submit(async () => {
            const { error } = await mfa().challengeAndVerify({
              factorId: enroll.id,
              code: code.trim(),
            });
            if (error) throw new Error("That code is not correct.");
            setEnroll(null);
            await refresh();
            return "Two-factor login is on.";
          })}
        >
          <p>Scan this with an authenticator app, then enter the 6-digit code.</p>
          <img src={enroll.qr} alt="QR code for your authenticator app" width="200" height="200" />
          <p className="ga-muted" style={{ wordBreak: "break-all" }}>
            Or type this key: {enroll.secret}
          </p>
          <Field label="Code">
            <input
              className="ga-input"
              style={{ maxWidth: 200 }}
              inputMode="numeric"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </Field>
          <button className="ga-btn ga-primary" disabled={busy}>
            Confirm
          </button>
        </form>
      ) : (
        <button
          type="button"
          className="ga-btn"
          disabled={busy}
          onClick={() =>
            void submit(async () => {
              // Clear any half-finished setup first.
              const { data: list } = await mfa().listFactors();
              for (const f of list?.all ?? []) {
                if (f.status !== "verified") await mfa().unenroll({ factorId: f.id });
              }
              const { data, error } = await mfa().enroll({ factorType: "totp" });
              if (error) throw error;
              setEnroll({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
              return "Keep the key somewhere safe.";
            })()
          }
        >
          Set up
        </button>
      )}
    </section>
  );
}

export function SettingsScreen() {
  const query = useAdmin<Settings>("admin_get_settings");
  const router = useRouter();
  return (
    <>
      <PageHead title="Settings" />
      <Load query={query}>{(settings) => <SettingsForm initial={settings} />}</Load>
      <NewsletterSettings />
      <TwoFactor />
      <section className="ga-card">
        <h2>Sessions</h2>
        <p className="ga-muted" style={{ marginBottom: 10 }}>
          Signs you out on every device, including this one.
        </p>
        <button
          type="button"
          className="ga-btn ga-danger"
          onClick={async () => {
            await logoutAdmin({ data: { everywhere: true } });
            await router.navigate({ to: "/admin/login" });
          }}
        >
          Sign out everywhere
        </button>
      </section>
    </>
  );
}

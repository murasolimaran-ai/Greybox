import { useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { errorText } from "@/admin/components/api";
import { ErrorBox, Field } from "@/admin/components/ui";
import { browserClient } from "@/admin/media/storage";
import { loginAdmin, registerAdmin, type AdminState } from "@/admin/server/auth.functions";
import { registerSchema } from "@/admin/server/auth.schema";

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="ga-root">
      <main className="ga-auth">
        <div className="ga-card">
          <p className="ga-brand" style={{ marginBottom: 18 }}>
            <img src="/greybox-logo-192.png" alt="" width="32" height="32" /> GreyBox Admin
          </p>
          <h1 style={{ fontSize: "1.35rem", fontWeight: 700, marginBottom: 16 }}>{title}</h1>
          {children}
        </div>
      </main>
    </div>
  );
}

export function SetupNotice({ problem }: { problem: string }) {
  return (
    <Shell title="Setup needed">
      <p className="ga-info">{problem}</p>
      <p className="ga-muted">Step by step instructions are in docs/BLOG_SETUP.md.</p>
    </Shell>
  );
}

export function LoginScreen({ state }: { state: AdminState }) {
  const router = useRouter();
  const [needsCode, setNeedsCode] = useState(state.needsCode);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const done = () => router.navigate({ to: "/admin/dashboard" });

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      if (needsCode) {
        const auth = browserClient().auth;
        const { data: factors } = await auth.mfa.listFactors();
        const factor = factors?.totp[0];
        if (!factor) throw new Error("Log in again.");
        const { error: wrong } = await auth.mfa.challengeAndVerify({
          factorId: factor.id,
          code: String(form.get("code")).trim(),
        });
        if (wrong) throw new Error("That code is not correct.");
        await done();
        return;
      }
      const result = await loginAdmin({
        data: { userId: String(form.get("userId")), password: String(form.get("password")) },
      });
      if (!result.ok) setError(result.message);
      else if (result.needsCode) setNeedsCode(true);
      else await done();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title={needsCode ? "Enter your 6-digit code" : "Log in"}>
      <form method="post" onSubmit={submit}>
        <ErrorBox error={error} />
        {needsCode ? (
          <Field label="Code from your authenticator app" key="code">
            <input
              className="ga-input"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              maxLength={6}
              autoFocus
            />
          </Field>
        ) : (
          <>
            <Field label="User ID">
              <input
                className="ga-input"
                name="userId"
                autoComplete="username"
                autoCapitalize="none"
                required
              />
            </Field>
            <Field label="Password">
              <input
                className="ga-input"
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </Field>
          </>
        )}
        <button className="ga-btn ga-primary" style={{ width: "100%" }} disabled={busy}>
          {busy ? "Please wait…" : needsCode ? "Verify" : "Login"}
        </button>
      </form>
    </Shell>
  );
}

const FIELDS = [
  ["name", "Name", "text", "name"],
  ["userId", "User ID", "text", "username"],
  ["mobile", "Mobile number", "tel", "tel"],
  ["password", "Password", "password", "new-password"],
  ["confirm", "Confirm password", "password", "new-password"],
  ["setupCode", "Setup code", "password", "off"],
] as const;

export function RegisterScreen() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    const checked = registerSchema.safeParse(values);
    if (!checked.success) {
      setError(checked.error.issues.map((i) => i.message).join(". "));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await registerAdmin({ data: values as never });
      if (!result.ok) setError(result.message);
      else await router.navigate({ to: "/admin/dashboard" });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title="Register the admin">
      <p className="ga-info">This works once. After this, only login is available.</p>
      <form method="post" onSubmit={submit} noValidate>
        <ErrorBox error={error} />
        {FIELDS.map(([name, label, type, complete]) => (
          <Field
            key={name}
            label={label}
            hint={name === "setupCode" ? "ADMIN_SETUP_CODE from your .env.local file" : undefined}
          >
            <input
              className="ga-input"
              name={name}
              type={type}
              autoComplete={complete}
              autoCapitalize={name === "userId" ? "none" : undefined}
              required
            />
          </Field>
        ))}
        <button className="ga-btn ga-primary" style={{ width: "100%" }} disabled={busy}>
          {busy ? "Creating…" : "Register"}
        </button>
      </form>
    </Shell>
  );
}

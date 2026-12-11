let loaded = false;

/** Server-only variables. Vite does not put .env.local into process.env, so load it once. */
export function serverEnv(name: string): string {
  if (!process.env[name] && !loaded) {
    loaded = true;
    try {
      process.loadEnvFile(".env.local");
    } catch {
      // No local env file (for example on Vercel).
    }
  }
  return process.env[name] ?? "";
}

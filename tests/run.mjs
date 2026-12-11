// Vitest fails on Windows when the folder is opened as "c:\..." (lower case),
// so start it with an upper-case drive letter.
import { spawnSync } from "node:child_process";

const cwd = process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase());
const result = spawnSync(process.execPath, [`${cwd}/node_modules/vitest/vitest.mjs`, "run"], {
  cwd,
  stdio: "inherit",
});
process.exit(result.status ?? 1);

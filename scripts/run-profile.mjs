import { spawnSync } from "node:child_process";

const [profile, script, ...args] = process.argv.slice(2);
if (!["local", "dev", "prod"].includes(profile) || !script || !process.env.npm_execpath) {
  throw new Error("Run a package script with APP_ENV=local, dev or prod.");
}
const result = spawnSync(process.execPath, [process.env.npm_execpath, "run", script, ...(args.length ? ["--", ...args] : [])], {
  stdio: "inherit",
  env: { ...process.env, APP_ENV: profile },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;

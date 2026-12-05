import { readdir, readFile, mkdir, copyFile } from "node:fs/promises";
import path from "node:path";
const source = process.cwd(),
  target = path.resolve("../../work/submission-stage");
await mkdir(target, { recursive: true });
const excluded = new Set([
  "node_modules",
  "dist",
  ".env",
  ".local",
  "test-results",
  "playwright-report",
  ".git",
]);
async function copy(dir, relative = "") {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (
      excluded.has(entry.name) ||
      (entry.name.startsWith(".env.") && entry.name !== ".env.example") ||
      entry.name.endsWith(".log")
    )
      continue;
    const rel = path.join(relative, entry.name),
      from = path.join(dir, entry.name),
      to = path.join(target, rel);
    if (entry.isDirectory()) {
      await mkdir(to, { recursive: true });
      await copy(from, rel);
    } else if (entry.isFile()) await copyFile(from, to);
  }
}
await copy(source);
const secretFile = await readFile(
  process.env.RESOLVEIT_ENV_FILE || "../../work/local.env",
  "utf8",
);
const secrets = secretFile
  .split(/\r?\n/)
  .filter((x) =>
    /^(SESSION_SECRET|DEMO_PASSWORD|APP_DB_PASSWORD|POSTGRES_PASSWORD)=/.test(
      x,
    ),
  )
  .map((x) => x.slice(x.indexOf("=") + 1))
  .filter(Boolean);
let files = 0;
async function scan(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) await scan(p);
    else {
      files++;
      const bytes = await readFile(p);
      if (secrets.some((s) => bytes.includes(Buffer.from(s))))
        throw Error("Private credential found in submission file " + p);
    }
  }
}
await scan(target);
console.log("Clean source staged and credential-scanned:", files, "files");

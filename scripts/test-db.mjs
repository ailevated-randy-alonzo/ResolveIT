import "./env.mjs";
import { spawnSync } from "node:child_process";
const main = new URL(process.env.DATABASE_URL);
const test = new URL(process.env.TEST_DATABASE_URL);
if (
  process.env.NODE_ENV === "production" ||
  !["127.0.0.1", "localhost", "[::1]"].includes(test.hostname) ||
  test.pathname !== "/resolveit_test" ||
  decodeURIComponent(main.pathname) === decodeURIComponent(test.pathname)
)
  throw Error("Tests require a distinct local resolveit_test database.");
const env = {
  ...process.env,
  DATABASE_URL: test.href,
  NODE_ENV: "test",
  PORT: "4179",
  APP_ORIGIN: "http://127.0.0.1:4179",
};
function run(args) {
  const r = spawnSync(process.execPath, args, { stdio: "inherit", env });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
run(["node_modules/prisma/build/index.js", "migrate", "deploy"]);
run(["--import", "tsx", "apps/api/prisma/seed.ts"]);
if (process.argv[2] === "integration")
  run(["node_modules/vitest/vitest.mjs", "run", "tests/integration"]);
else if (process.argv[2] === "e2e")
  run(["node_modules/@playwright/test/cli.js", "test", ...process.argv.slice(3)]);
else throw Error("Unknown test suite.");

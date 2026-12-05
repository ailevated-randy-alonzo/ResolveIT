import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
const secret = () => randomBytes(32).toString("hex");
const pass = secret();
const base = "postgresql://resolveit:" + pass + "@127.0.0.1:15439/";
const settings = {
  DATABASE_URL: base + "resolveit",
  TEST_DATABASE_URL: base + "resolveit_test",
  POSTGRES_PASSWORD: secret(),
  APP_DB_PASSWORD: pass,
  SESSION_SECRET: secret(),
  DEMO_PASSWORD: secret().slice(0, 24),
  APP_ORIGIN: "http://127.0.0.1:4178",
  PORT: 4178,
  TRUST_PROXY_HOPS: 0,
};
writeFileSync(
  process.env.RESOLVEIT_ENV_FILE || ".env",
  Object.entries(settings)
    .map(([key, value]) => key + "=" + value)
    .join("\n") + "\n",
  { flag: "wx", mode: 0o600 },
);
console.log(
  "Generated private local settings. Existing settings are never overwritten.",
);


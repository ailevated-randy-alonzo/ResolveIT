import { defineConfig } from "prisma/config";
import dotenv from "dotenv";
dotenv.config({ path: process.env.RESOLVEIT_ENV_FILE || ".env" });
export default defineConfig({
  schema: "apps/api/prisma/schema.prisma",
  migrations: { path: "apps/api/prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL },
});

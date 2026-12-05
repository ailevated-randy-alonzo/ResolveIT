import "./env.mjs";
import { spawnSync } from "node:child_process";
const [cmd, ...args] = process.argv.slice(2);
const isPrisma = cmd === "prisma";
const result = spawnSync(
  isPrisma ? process.execPath : cmd,
  isPrisma ? ["node_modules/prisma/build/index.js", ...args] : args,
  { stdio: "inherit", env: process.env },
);
if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);

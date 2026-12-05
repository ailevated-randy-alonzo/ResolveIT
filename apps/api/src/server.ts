import { app } from "./app.js";
import { env, db, pool } from "./core.js";
import { store } from "./auth.js";
await db.$connect();
const host = env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1";
const server = app.listen(env.PORT, host, () =>
  console.log("ResolveIT listening on " + host + ":" + env.PORT),
);
const close = () =>
  server.close(async () => {
    await store.close();
    await pool.end();
    await db.$disconnect();
    process.exit(0);
  });
process.on("SIGTERM", close);
process.on("SIGINT", close);

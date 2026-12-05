import { test, expect, request } from "@playwright/test";
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
const origin = "http://127.0.0.1:4180";
async function start() {
  const child = spawn(
    process.execPath,
    ["dist/server/apps/api/src/server.js"],
    {
      env: { ...process.env, PORT: "4180", APP_ORIGIN: origin },
      stdio: ["ignore", "pipe", "inherit"],
      windowsHide: true,
    },
  );
  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(Error("Restart test startup timed out")),
      15000,
    );
    child.stdout.on("data", (chunk) => {
      if (String(chunk).includes("ResolveIT listening")) {
        clearTimeout(timeout);
        resolve();
      }
    });
    child.once("exit", (code) => {
      clearTimeout(timeout);
      reject(Error("Startup ended " + code));
    });
  });
  return child;
}
async function stop(child: ChildProcess) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const done = once(child, "exit");
  child.kill();
  await done;
}
test("Saved ticket and signed-in session survive an Express process restart", async () => {
  if (
    process.env.NODE_ENV !== "test" ||
    new URL(process.env.DATABASE_URL!).pathname !== "/resolveit_test"
  )
    throw Error("Isolated test DB required");
  const client = await request.newContext({ baseURL: origin });
  let processHandle = await start();
  try {
    let token = (await (await client.get("/api/v1/auth/csrf")).json()).data
      .token;
    const auth = await client.post("/api/v1/auth/login", {
      headers: { "X-CSRF-Token": token },
      data: {
        email: "requester1@resolveit.example",
        password: process.env.DEMO_PASSWORD,
      },
    });
    expect(auth.status()).toBe(200);
    token = (await auth.json()).data.csrf;
    const category = (await (await client.get("/api/v1/categories")).json())
      .data[0];
    const subject = "Restart verification " + randomUUID().slice(0, 8);
    const record = await client.post("/api/v1/tickets", {
      headers: { "X-CSRF-Token": token },
      data: {
        subject,
        description: "Verify persistence through application restart.",
        categoryId: category.id,
        impact: "LOW",
        urgency: "MEDIUM",
      },
    });
    expect(record.status()).toBe(201);
    const id = (await record.json()).data.id;
    await stop(processHandle);
    processHandle = await start();
    const persisted = await client.get("/api/v1/tickets/" + id);
    expect(persisted.status()).toBe(200);
    expect((await persisted.json()).data.subject).toBe(subject);
  } finally {
    await stop(processHandle);
    await client.dispose();
  }
});

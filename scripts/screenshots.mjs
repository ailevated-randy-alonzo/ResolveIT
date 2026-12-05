import "./env.mjs";
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";
import path from "node:path";
const url = new URL(process.env.APP_ORIGIN);
if (
  process.env.NODE_ENV === "production" ||
  !["127.0.0.1", "localhost"].includes(url.hostname)
)
  throw Error("Capture requires a local synthetic demo.");
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
});
const saved = path.resolve("docs/screenshots");
await mkdir(saved, { recursive: true });
const page = await browser.newPage({
  baseURL: url.origin,
  viewport: { width: 1440, height: 980 },
  reducedMotion: "reduce",
});
try {
  await page.goto("/login");
  await page.getByRole("heading", { name: "Welcome back" }).waitFor();
  await page.screenshot({ path: path.join(saved, "login.png") });
  await page.getByLabel("Email address").fill("admin@resolveit.example");
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.DEMO_PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("heading", { name: "Recent tickets" }).waitFor();
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: width < 768 ? 844 : 980 });
    await page.locator(".recharts-area-area").waitFor();
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    await page.screenshot({
      path: path.join(saved, "overview-" + width + ".png"),
      fullPage: true,
    });
  }
  await page.getByRole("link", { name: "All tickets", exact: true }).click();
  await page.locator("a.subject").first().waitFor();
  await page.screenshot({ path: path.join(saved, "tickets.png") });
  await page.locator("a.subject").first().click();
  await page.getByRole("heading", { name: "Ticket details" }).waitFor();
  await page.locator(".entry").first().waitFor();
  await page.screenshot({ path: path.join(saved, "ticket-detail.png") });
  await page.goto("/app/knowledge");
  await page.locator(".article-card").first().waitFor();
  await page.screenshot({ path: path.join(saved, "knowledge.png") });
  console.log(
    "Captured login, five dashboard widths, list, detail and knowledge pages.",
  );
} finally {
  await browser.close();
}

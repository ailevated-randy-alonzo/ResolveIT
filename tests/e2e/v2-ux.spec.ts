import AxeBuilder from "@axe-core/playwright";
import { test, expect, type Page } from "@playwright/test";

const pass = process.env.DEMO_PASSWORD!;

async function login(page: Page, key: string) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(key + "@resolveit.example");
  await page.getByLabel("Password", { exact: true }).fill(pass);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Service overview" }),
  ).toBeVisible();
}

test("v2.0 shell supports collapsible sidebar, account menu, same-tab KB navigation, and structured reader", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, "admin");

  // Collapsible desktop sidebar
  const collapseBtn = page.getByRole("button", { name: "Collapse sidebar" });
  await collapseBtn.click();
  await expect(
    page.getByRole("button", { name: "Expand sidebar" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Expand sidebar" }).click();

  // Account dropdown menu
  await page.getByRole("button", { name: "Account menu" }).click();
  await expect(
    page.getByRole("menuitem", { name: "Account settings" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("menuitem", { name: "Account settings" }),
  ).toHaveCount(0);

  // Knowledge base stays in same tab and highlights nav on nested article route
  await page.getByRole("link", { name: "Knowledge base" }).click();
  await expect(
    page.getByRole("heading", { name: "Knowledge base" }),
  ).toBeVisible();
  const initialPages = page.context().pages().length;
await page.locator("a.article-card").first().click();
  await expect(page).toHaveURL(/\/app\/knowledge\/[0-9a-f-]+$/);
  expect(page.context().pages().length).toBe(initialPages);
  await expect(
    page.locator('aside.sidebar a[aria-current="page"]'),
  ).toContainText("Knowledge base");
});

test("v2.0 ticket list preserves filter state on back navigation and supports 1920px viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await login(page, "admin");

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);

  await page.getByRole("link", { name: "All tickets", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Filter status" })
    .selectOption("OPEN");
  await expect(page).toHaveURL(/status=OPEN/);
  await page.locator("a.subject").first().click();
  await expect(page).toHaveURL(/\/app\/tickets\/[0-9a-f-]+$/);
  await page.getByRole("link", { name: "Tickets", exact: true }).click();
  await expect(page).toHaveURL(/status=OPEN/);
});

test("v2.0 knowledge base and account settings pass automated axe WCAG AA rules", async ({
  page,
}) => {
  await login(page, "admin");
  for (const path of ["/app/knowledge", "/app/settings", "/app/admin/users"]) {
    await page.goto(path);
    await page.waitForSelector("main#content h1");
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      violations.map((v) => ({
        id: v.id,
        targets: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
  }
});


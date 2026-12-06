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

test("v2.1 dashboard KPI cards navigate to grouped ticket filters", async ({
  page,
}) => {
  await login(page, "admin");

  const groups = [
    {
      filter: "OPEN_WORK",
      statuses: ["OPEN", "IN_PROGRESS"],
    },
    {
      filter: "COMPLETED",
      statuses: ["RESOLVED", "CLOSED"],
    },
  ];

  for (const group of groups) {
    const responsePromise = page.waitForResponse(
      (response) => {
        const url = new URL(response.url());

        return (
          url.pathname === "/api/v1/tickets" &&
          url.searchParams.get("status") === group.filter &&
          response.request().method() === "GET" &&
          response.status() === 200
        );
      },
    );

    const card = page.locator(
      `a[href="/app/tickets?status=${group.filter}"]`,
    );

    await expect(card.locator("strong")).toHaveText(/^\d+$/);

    const expectedTotal = Number(
      await card.locator("strong").innerText(),
    );

    await card.click();

    const response = await responsePromise;
    const body = await response.json();

    expect(body.meta.total).toBe(expectedTotal);

    await expect(page).toHaveURL(
      new RegExp("status=" + group.filter),
    );

    await expect(
      page.getByRole("combobox", { name: "Filter status" }),
    ).toHaveValue(group.filter);

    expect(
      body.data.every((row: { status: string }) =>
        group.statuses.includes(row.status),
      ),
    ).toBe(true);

    await page.goBack();

    await expect(
      page.getByRole("heading", { name: "Service overview" }),
    ).toBeVisible();
  }

  await page.getByRole("link", {
    name: "All tickets",
    exact: true,
  }).click();

  await page
    .getByRole("combobox", { name: "Filter status" })
    .selectOption("OPEN");

  await expect(
    page.getByRole("combobox", { name: "Filter status" }),
  ).toHaveValue("OPEN");

  await expect(page).toHaveURL(/status=OPEN$/);
});

test("v2.1 dashboard activity chart displays accurate daily counts", async ({
  page,
}) => {
  const counts = [1, 2, 0, 4, 3, 2, 1];
  const activity = counts.map((count, i) => ({
    day: `2026-12-0${i + 1}`,
    count,
  }));

  await page.route("**/api/v1/dashboard", async (route) => {
    const response = await route.fetch();
    const body = await response.json();

    body.data.activity = activity;

    await route.fulfill({ response, json: body });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, "admin");

  await expect(
    page.locator(".activity-context strong"),
  ).toHaveText("13");

  const chart = page.locator(".chart");

  await expect(
    chart.locator(".recharts-area-curve"),
  ).toBeVisible();

  const dots = chart.locator(".recharts-area-dot");

  await expect(dots).toHaveCount(7);

  const point = await dots.nth(3).boundingBox();
  const surface = await chart.locator(".recharts-surface").boundingBox();

  if (!point || !surface) {
    throw new Error("Chart geometry is unavailable.");
  }

  await page.mouse.move(
    point.x + point.width / 2,
    surface.y + surface.height / 2,
    { steps: 10 },
  );

  const tooltip = chart.locator(".recharts-tooltip-wrapper");

  await expect(tooltip).toBeVisible();
  await expect(tooltip).toContainText("Dec 4 (UTC)");
  await expect(tooltip).toContainText("Tickets created");
  await expect(tooltip).toContainText("4");

  await page
    .getByText("View daily counts (accessible summary)", {
      exact: true,
    })
    .click();

  const rows = page.getByRole("table", { name: "Daily ticket counts in UTC" }).locator("tbody tr");

  await expect(rows).toHaveCount(7);

  for (let i = 0; i < counts.length; i++) {
    await expect(rows.nth(i).getByRole("rowheader")).toHaveText(`Dec ${i + 1}`);
    await expect(rows.nth(i).getByRole("cell")).toHaveText(String(counts[i]));
  }

  await expect(page.locator(".chart-empty")).toHaveCount(0);
});

test("v2.1 dashboard handles zero activity on mobile", async ({
  page,
}) => {
  await page.route("**/api/v1/dashboard", async (route) => {
    const response = await route.fetch();
    const body = await response.json();

    body.data.activity = Array.from({ length: 7 }, (_, i) => ({
      day: `2026-12-0${i + 1}`,
      count: 0,
    }));

    await route.fulfill({ response, json: body });
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, "admin");

  await expect(
    page.locator(".activity-context strong"),
  ).toHaveText("0");

  await expect(
    page.getByText("No tickets were created during this period.", {
      exact: true,
    }),
  ).toBeVisible();

  await expect(
    page.locator(".chart .recharts-area-dot"),
  ).toHaveCount(7);

  await page
    .getByText("View daily counts (accessible summary)", {
      exact: true,
    })
    .click();

  const rows = page.getByRole("table", { name: "Daily ticket counts in UTC" }).locator("tbody tr");

  await expect(rows).toHaveCount(7);

  for (let i = 0; i < 7; i++) {
    await expect(rows.nth(i).getByRole("rowheader")).toHaveText(`Dec ${i + 1}`);
    await expect(rows.nth(i).getByRole("cell")).toHaveText("0");
  }

  await expect.poll(
    () =>
      page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
    { timeout: 5000 },
  ).toBeLessThanOrEqual(0);
});

import AxeBuilder from "@axe-core/playwright";
import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
const pass = process.env.DEMO_PASSWORD!,
  run = randomUUID().slice(0, 8);
async function login(page: Page, key: string) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(key + "@resolveit.example");
  await page.getByLabel("Password", { exact: true }).fill(pass);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Service overview" }),
  ).toBeVisible();
}
test("Requester registers, validates a ticket, saves plain text, refreshes and signs out", async ({
  page,
}) => {
  await page.goto("/register");
  await page.getByLabel("Full name").fill("UI Example");
  await page.getByLabel("Email address").fill(run + "@browser.example");
  await page.getByLabel("Password", { exact: true }).fill(pass);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/login/);
  await page.getByLabel("Email address").fill(run + "@browser.example");
  await page.getByLabel("Password", { exact: true }).fill(pass);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Service overview" }),
  ).toBeVisible();
  await page.goto("/app/tickets/new");
  await page.getByRole("button", { name: "Submit ticket" }).click();
  await expect(page.getByLabel("Subject")).toBeFocused();
  const subject = "Browser check " + run;
  await page.getByLabel("Subject").fill(subject);
  await page
    .getByRole("combobox", { name: "Category", exact: true })
    .selectOption({ index: 1 });
  await page
    .getByLabel("Description")
    .fill("Literal markup sample: <b>keep as plain text</b>.");
  await page.getByRole("button", { name: "Submit ticket" }).click();
  await expect(page.getByRole("heading", { name: subject })).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("Literal markup sample: <b>keep as plain text</b>.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator(".prose b")).toHaveCount(0);
  await page.getByLabel("Public reply").fill("The new ticket is saved.");
  await page.getByRole("button", { name: "Post reply" }).click();
  await expect(
    page.getByText("The new ticket is saved.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/login/);
});
test("Administrator assigns, technician replies and resolves, requester closes, administrator archives and restores", async ({
  browser,
}) => {
  const contexts = await Promise.all([
    browser.newContext(),
    browser.newContext(),
    browser.newContext(),
  ]);
  const [owner, admin, tech] = await Promise.all(
    contexts.map((c) => c.newPage()),
  );
  try {
    await Promise.all([
      login(owner, "requester1"),
      login(admin, "admin"),
      login(tech, "tech1"),
    ]);
    const subject = "End-to-end assignment " + run;
    await owner.goto("/app/tickets/new");
    await owner.getByLabel("Subject").fill(subject);
    await owner
      .getByRole("combobox", { name: "Category", exact: true })
      .selectOption({ index: 1 });
    await owner
      .getByLabel("Description")
      .fill("Please verify the training room display connection.");
    await owner.getByRole("button", { name: "Submit ticket" }).click();
    await expect(owner.getByRole("heading", { name: subject })).toBeVisible();
    const url = owner.url();
    await admin.goto(url);
    await admin.getByRole("button", { name: "Assign technician" }).click();
    await admin
      .getByRole("combobox", { name: "Technician", exact: true })
      .selectOption({ label: "Rowan Finch" });
    await admin.getByRole("button", { name: "Confirm", exact: true }).click();
    await expect(admin.getByRole("dialog")).toHaveCount(0);
    await tech.goto(url);
    await tech.getByRole("button", { name: "Move to In progress" }).click();
    await tech.getByRole("button", { name: "Confirm", exact: true }).click();
    await expect(
      tech.getByRole("button", { name: "Move to Resolved" }),
    ).toBeVisible();
    await tech.getByRole("button", { name: "Internal notes" }).click();
    await tech.getByLabel("Staff-only note").fill("Staff check " + run);
    await tech.getByRole("button", { name: "Add note" }).click();
    await expect(
      tech.getByText("Staff check " + run, { exact: true }),
    ).toBeVisible();
    await tech.getByRole("button", { name: "Conversation" }).click();
    await tech.getByLabel("Public reply").fill("The display is connected.");
    await tech.getByRole("button", { name: "Post reply" }).click();
    await expect(
      tech.getByText("The display is connected.", { exact: true }),
    ).toBeVisible();
    await tech.getByRole("button", { name: "Move to Resolved" }).click();
    await tech
      .getByLabel("Resolution summary")
      .fill("Reseated the training display cable.");
    await tech.getByRole("button", { name: "Confirm", exact: true }).click();
    await expect(
      tech.getByRole("heading", { name: "Resolution", exact: true }),
    ).toBeVisible();
    await owner.reload();
    await expect(
      owner.getByRole("button", { name: "Internal notes" }),
    ).toHaveCount(0);
    await owner.getByRole("button", { name: "Move to Closed" }).click();
    await owner.getByRole("button", { name: "Confirm", exact: true }).click();
    await expect(owner.getByLabel("Public reply")).toHaveCount(0);
    await admin.reload();
    for (const action of ["Archive ticket", "Restore ticket"]) {
      await admin.getByRole("button", { name: action }).click();
      await admin.getByRole("button", { name: "Confirm", exact: true }).click();
      await expect(admin.getByRole("dialog")).toHaveCount(0);
    }
  } finally {
    await Promise.all(contexts.map((c) => c.close()));
  }
});
test("Technician creates, edits and deletes a knowledge draft", async ({
  page,
}) => {
  await login(page, "tech2");
  await page.goto("/app/knowledge/new");
  await page.getByLabel("Title", { exact: true }).fill("Browser draft " + run);
  await page
    .getByRole("combobox", { name: "Category", exact: true })
    .selectOption({ index: 1 });
  await page
    .getByLabel("Article body")
    .fill("A browser-authored guide with detailed instructions.");
  await page.getByRole("button", { name: "Save draft" }).click();
  await page.getByRole("link", { name: "Edit draft" }).click();
  await page.getByLabel("Title", { exact: true }).fill("Edited guide " + run);
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(
    page.getByRole("heading", { name: "Edited guide " + run }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Knowledge base" }),
  ).toBeVisible();
});
test("Dashboard fits five widths and mobile drawer supports keyboard navigation", async ({
  page,
}) => {
  await login(page, "admin");
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(
      page.getByRole("heading", { name: "Recent tickets" }),
    ).toBeVisible();
    await expect.poll(
      () =>
        page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        ),
      {
        message: `Horizontal overflow at ${width}px`,
        timeout: 5000,
      },
    ).toBeLessThanOrEqual(0);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.getByRole("button", { name: "Open menu" });
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.click();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Categories" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Ticket categories" }),
  ).toBeVisible();
});

test("Login and administrator dashboard pass the selected automated accessibility rules", async ({
  page,
}) => {
  await page.goto("/login");
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
  const check = async () => {
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      violations.map((v) => ({
        id: v.id,
        targets: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
  };
  await check();
  await login(page, "admin");
  await check();
});

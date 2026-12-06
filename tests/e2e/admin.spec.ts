import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
test("Administrator manages categories, filters users and tickets, updates profile and reads notifications", async ({
  page,
}) => {
  const name = "Browser category " + randomUUID().slice(0, 8);
  await page.goto("/login");
  await page.getByLabel("Email address").fill("admin@resolveit.example");
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.DEMO_PASSWORD!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Service overview" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Categories", exact: true }).click();
  await expect(page.getByRole("table", { name: "Ticket categories" })).toBeVisible();
  await page.getByRole("button", { name: "New category", exact: true }).click();
  const createDialog = page.getByRole("dialog", { name: "New category", exact: true });
  await expect(createDialog).toBeVisible();
  await createDialog.getByLabel("Category name").fill(name);
  await createDialog
    .getByLabel("Description", { exact: true })
    .fill("Synthetic browser verification.");
  const creation = page.waitForResponse(response =>
    response.request().method() === "POST" &&
    new URL(response.url()).pathname === "/api/v1/categories",
  );
  await createDialog.getByRole("button", { name: "Confirm changes" }).click();
  const created = await creation;
  expect(created.ok(), "Category creation must succeed").toBe(true);
  // Native modal dialogs make the underlying search field inert until closed.
  await expect(createDialog).toBeHidden();
  const categorySearch = page.getByRole("textbox", { name: "Search categories" });
  await categorySearch.fill(name);
  await expect(categorySearch).toHaveValue(name);
  await expect(page.getByRole("cell", { name, exact: true })).toBeVisible();
  await page
    .getByRole("row")
    .filter({ hasText: name })
    .getByRole("button", { name: "Edit", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Account or category state" })
    .selectOption("false");
  await page.getByRole("button", { name: "Confirm changes" }).click();
  await expect(
    page
      .getByRole("row")
      .filter({ hasText: name })
      .getByText("Inactive", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("row")
    .filter({ hasText: name })
    .getByRole("button", { name: "Edit", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Account or category state" })
    .selectOption("true");
  await page.getByRole("button", { name: "Confirm changes" }).click();
  await expect(
    page
      .getByRole("row")
      .filter({ hasText: name })
      .getByText("Active", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Users", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Filter role" })
    .selectOption("TECHNICIAN");
  await page
    .getByRole("textbox", { name: "Search users" })
    .fill("tech1@resolveit.example");
  await expect(
    page.getByText("tech1@resolveit.example", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "All tickets", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Search tickets" })
    .fill("RIT-000001");
  await expect(page.locator("a.subject")).toHaveCount(1);
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page
    .getByRole("combobox", { name: "Filter status" })
    .selectOption("PENDING");
  await expect(page.locator("tbody tr").first()).toBeVisible();
  await expect(page.locator("tbody .chip.PENDING").first()).toBeVisible();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await page.getByLabel("Full name").fill("Avery Vale");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(
    page.locator("#content").getByText("Profile updated.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Notifications", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Notifications", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Audit log", exact: true }).click();
  await expect(
    page.getByRole("cell", { name: "Category updated", exact: true }).first(),
  ).toBeVisible();
});

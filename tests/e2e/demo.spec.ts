import { test, expect } from "@playwright/test";
test("sample persona can inspect a transaction", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Log On" }).first().click();
  await page.getByRole("radio", { name: /^Username/ }).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Username", { exact: true }).fill("Sample Blue");
  await page.getByLabel("Date of birth", { exact: true }).fill("1990-01-01");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("4-digit passcode").fill("0000");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(
    page.getByRole("heading", { name: "Merchant account overview" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "TXN-001", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("15,750");
});
test("anonymous edits are denied", async ({ request }) => {
  expect(
    (await request.post("/api/admin/scenarios", { data: {} })).status(),
  ).toBe(403);
});
test("mobile drawer allows filtering and exporting the demo ledger", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await page.getByRole("link", { name: "Transaction and Manage", exact: true }).click();
  await page.getByLabel("Search", { exact: true }).fill("DEMO-TXN-003");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  expect((await download).suggestedFilename()).toBe("transactions.csv");
});

test("display preferences and notification state survive navigation", async ({
  page,
}) => {
  await page.goto("/settings");
  await page.getByLabel("Display timezone").selectOption("UTC");
  await page.getByLabel("Row spacing").selectOption("Compact");
  await page.reload();
  await expect(page.getByLabel("Display timezone")).toHaveValue("UTC");
  await expect(page.getByLabel("Row spacing")).toHaveValue("Compact");
  await page.goto("/notifications");
  await page.getByRole("button", { name: "Mark read" }).first().click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Read", exact: true }),
  ).toHaveCount(1);
});

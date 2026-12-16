import { test, expect } from "@playwright/test";

for (const method of [
  "Username",
  "Customer number",
  "PhoneBanking number",
  "PAN number",
]) {
  test(`demo entry via ${method}`, async ({ page }) => {
    await page.goto("/log-on");
    const isPan = method === "PAN number";
    const sample = isPan ? "ABCDE1234F" : "Blue-oak-482";
    const emailExample = "alex@example.com";
    const inputs = isPan ? [sample, emailExample] : [sample];
    const sent: string[] = [];
    page.on("request", (request) => {
      if (
        inputs.some((value) =>
          (request.url() + request.postData()).includes(value),
        )
      )
        sent.push(request.url());
    });
    await page.getByRole("radio", { name: new RegExp("^" + method) }).check();
    await page.getByRole("button", { name: "Continue" }).click();
    const input = page.getByLabel(isPan ? "PAN" : "Username", { exact: true });
    await input.fill("   ");
    await input.press("Enter");
    await expect(input).toBeVisible();
    await input.fill(sample);
    if (method === "Username") {
      await page.getByLabel("Date of birth", { exact: true }).fill("1990-01-01");
    }
    if (isPan) {
      await input.press("Enter");
      await expect(page).toHaveURL(/\/log-on$/);
      await page.getByLabel("Email ID", { exact: true }).fill(emailExample);
    }
    await input.press("Enter");
    await expect(page).toHaveURL(/\/otp$/);
    await page.getByLabel("4-digit passcode").fill("123");
    await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
    await page.getByLabel("4-digit passcode").fill("1234");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/otp$/);
    await expect(page.getByRole("alert")).toContainText("Incorrect passcode");
    await page.getByLabel("4-digit passcode").fill("1357");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole("heading", { name: "Merchant account overview" }),
    ).toBeVisible();
    expect(sent).toEqual([]);
    const stored = await page.evaluate(() =>
      JSON.stringify([sessionStorage, localStorage]),
    );
    if (method === "Username") {
      expect(stored).toContain(sample);
      await expect(page.locator("header")).toContainText(sample);
      await page.reload();
      await expect(page.locator("header")).toContainText(sample);
    } else {
      for (const value of inputs) expect(stored).not.toContain(value);
    }
    expect(
      (await page.request.post("/api/admin/scenarios", { data: {} })).status(),
    ).toBe(403);
    expect(
      (
        await page.request.post("/api/demo/transactions", { data: {} })
      ).status(),
    ).toBe(405);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
  });
}

test.use({ hasTouch: true });
test("navigation by keyboard, pointer and touch", async ({ page }) => {
  await page.setViewportSize({ width: 1843, height: 888 });
  await page.goto("/");
  const banking = page.getByRole("button", { name: /^Banking Accounts/ });
  await banking.press("ArrowDown");
  await expect(
    page.getByRole("button", { name: "Savings Account", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(banking).toBeFocused();
  await page.getByRole("button", { name: /^Borrowing/ }).hover();
  await expect(page.getByText("Instant EMI")).toBeVisible();
  await page.touchscreen.tap(2, 300);
  await expect(page.getByText("Instant EMI")).toBeHidden();
  const nri = page.getByRole("button", { name: /^NRI NRI services/ });
  await nri.hover();
  await expect(
    page.getByRole("heading", { name: "Non-resident Indian services" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Tools and Calculators" }),
  ).toBeVisible();
  await expect(page.locator(".mega")).toHaveCSS("width", "1600px");
  await expect(page.locator("main.bound")).toHaveCSS("width", "1550px");
  await expect(page.locator("main.bound")).toHaveCSS("max-width", "1550px");
  await expect(page.locator(".hero img")).toHaveCSS("max-width", "1050px");
  await page.touchscreen.tap(2, 300);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Menu", exact: true }).tap();
  await nri.tap();
  await page.getByRole("button", { name: "NRE account", exact: true }).tap();
  await expect(page.getByRole("dialog")).toContainText("NRE account");
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
});

import { expect, test } from "@playwright/test";

test("a solo digital adventure can move, defend, and restore", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.getByRole("link", { name: "Create Adventure" }).click();
  await expect(page.getByRole("heading", { name: "Create Adventure" })).toBeVisible();
  await page.getByRole("button", { name: "Begin digital game" }).click();
  await expect(page.getByRole("heading", { name: "Grand Hall" })).toBeVisible();
  await expect(page.getByText("No enemies here.")).toBeVisible();
  await page.getByRole("tab", { name: "Castle" }).click();
  await page.getByRole("button", { name: "Move to Library" }).click();
  await expect(page.getByRole("heading", { name: "Library" })).toBeVisible();
  await page.getByRole("button", { name: "Defend" }).click();
  await expect(page.getByText(/defends for 2 Ward/)).toBeVisible();
  await page.getByRole("button", { name: "Restore this room" }).click();
  await expect(page.getByText(/restores Library/)).toBeVisible();
});

test("a second browser joins an open seat without seeing the host hand", async ({ browser }) => {
  const host = await browser.newPage();
  await host.goto("/digital");
  await host.getByLabel("Open seats for friends").fill("1");
  await host.getByRole("button", { name: "Begin digital game" }).click();
  await expect(host.getByRole("heading", { name: "Grand Hall" })).toBeVisible();
  const code = (await host.getByLabel("Join code").innerText()).trim();
  const guest = await browser.newPage();
  await guest.goto("/digital/join");
  await guest.getByLabel("Join code").fill(code);
  await guest.getByRole("button", { name: "Join digital game" }).click();
  await expect(guest.getByRole("heading", { name: "Grand Hall" })).toBeVisible();
  await expect(guest.getByRole("button", { name: "Play Wild Growth" })).toHaveCount(0);
  await host.getByRole("button", { name: "Defend" }).click();
  await expect(guest.getByText(/defends for 2 Ward/)).toBeVisible();
  await host.close();
  await guest.close();
});

test("the digital board stays usable on a phone width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/digital");
  await page.getByRole("button", { name: "Begin digital game" }).click();
  await expect(page.getByRole("heading", { name: "Grand Hall" })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow).toBe(false);
  await page.getByRole("tab", { name: "Castle" }).click();
  await page.getByRole("button", { name: "Move to Library" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Library" })).toBeVisible();
});

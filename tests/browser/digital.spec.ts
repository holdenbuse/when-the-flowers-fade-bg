import { expect, test } from "@playwright/test";

test("a solo digital adventure can move, defend, and restore", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.getByRole("link", { name: "Create Adventure" }).click();
  await expect(page.getByRole("heading", { name: "Create Adventure" })).toBeVisible();
  await page.getByRole("button", { name: "Begin digital game" }).click();
  await expect(page.getByRole("heading", { name: "Grand Hall" })).toBeVisible();
  await expect(page.getByText("No enemies here.")).toBeVisible();
  await page.getByRole("button", { name: "Move to Library" }).click();
  await expect(page.getByRole("heading", { name: "Library" })).toBeVisible();
  await page.getByRole("button", { name: "Defend" }).click();
  await expect(page.getByText(/defends for 2 Ward/).first()).toBeVisible();
  await page.getByRole("button", { name: "Restore this room" }).click();
  await expect(page.getByText(/restores Library/).first()).toBeVisible();
});

test("a second browser joins an open seat without seeing the host hand", async ({ browser }) => {
  const host = await browser.newPage();
  await host.goto("/digital");
  await host.getByRole("group", { name: "Open seats for friends" }).getByRole("radio", { name: "1", exact: true }).click();
  await host.getByRole("button", { name: "Begin digital game" }).click();
  await expect(host.getByRole("heading", { name: "Friends can join" })).toBeVisible();
  const code = (await host.getByLabel("Join code", { exact: true }).innerText()).trim();
  const guest = await browser.newPage();
  await guest.goto("/digital/join");
  await guest.getByLabel("Join code").fill(code);
  await guest.getByRole("button", { name: "Join digital game" }).click();
  await expect(guest.getByRole("heading", { name: "Grand Hall" })).toBeVisible();
  await expect(guest.getByRole("button", { name: "Play Wild Growth" })).toHaveCount(0);
  await host.getByRole("button", { name: "Enter the castle" }).click();
  await expect(host.getByRole("heading", { name: "Grand Hall" })).toBeVisible();
  await host.getByRole("button", { name: "Defend" }).click();
  await expect(guest.getByText(/defends for 2 Ward/).first()).toBeVisible();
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
  await page.getByRole("button", { name: "Move to Library" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Library" })).toBeVisible();
});

test("past adventures can be deleted from the menu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/digital");
  await page.getByRole("button", { name: "Begin digital game" }).click();
  await expect(page.getByRole("heading", { name: "Grand Hall" })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Round 1/ })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow).toBe(false);
  await page.getByRole("button", { name: "Delete past adventures" }).click();
  await page.getByRole("button", { name: "Keep them" }).click();
  await expect(page.getByRole("link", { name: /Round 1/ })).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Keep", exact: true }).click();
  await expect(page.getByRole("link", { name: /Round 1/ })).toBeVisible();
  const href = await page.getByRole("link", { name: /Round 1/ }).getAttribute("href");
  await page.getByRole("button", { name: "Delete past adventures" }).click();
  await page.getByRole("button", { name: "Delete them" }).click();
  await expect(page.getByText("No adventure is open in this browser yet.")).toBeVisible();
  await page.goto(href ?? "/digital/missing");
  await expect(page.getByRole("heading", { name: "The Way Is Barred" })).toBeVisible();
});

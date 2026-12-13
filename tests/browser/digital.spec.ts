import { expect, test, type Page } from "@playwright/test";

async function startSolo(page: Page) {
  await page.goto("/digital");
  await page.getByRole("button", { name: "Overview" }).click();
  await page.getByRole("button", { name: "Enter the castle" }).click();
  await page.waitForURL(/\/digital\/[0-9a-f-]+/);
}

async function skipIntro(page: Page) {
  await expect(page.getByRole("button", { name: "Skip" })).toBeVisible();
  await page.keyboard.press("Escape");
}

test("a solo digital adventure can move, defend, and restore", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.getByRole("link", { name: "Begin Adventure" }).click();
  await expect(page.getByRole("heading", { name: "Begin Adventure" })).toBeVisible();
  await page.getByRole("button", { name: "Overview" }).click();
  await page.getByRole("button", { name: "Enter the castle" }).click();
  await page.waitForURL(/\/digital\/[0-9a-f-]+/);
  await skipIntro(page);
  await expect(page.getByRole("main", { name: "Grand Hall battlefield" })).toBeVisible();
  await expect(page.getByText("The Grand Hall is quiet. Choose a door on the map.")).toBeVisible();
  await page.getByRole("button", { name: /Petalkeeper/ }).click();
  await expect(page.getByRole("heading", { name: "Petalkeeper" })).toBeVisible();
  await page.getByRole("button", { name: "Open in the Codex" }).click();
  await expect(page.getByRole("heading", { name: "Codex" })).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("main", { name: "Grand Hall battlefield" })).toBeVisible();
  await page.getByRole("button", { name: "Travel" }).click();
  await page.getByRole("button", { name: /Library.*1 AP/ }).click();
  await expect(page.getByRole("main", { name: "Library battlefield" })).toBeVisible();
  await page.getByRole("button", { name: "Restore room" }).click();
  await page.getByRole("button", { name: "Adventure log (L)" }).click();
  await expect(page.getByText(/restores Library/).first()).toBeVisible();
});

test("a second browser joins an open seat without seeing the host hand", async ({ browser }) => {
  const host = await browser.newPage();
  await host.goto("/digital");
  await host.getByRole("radiogroup", { name: "Open seats for friends" }).getByRole("radio", { name: "1", exact: true }).click();
  await host.getByRole("button", { name: "Overview" }).click();
  await host.getByRole("button", { name: "Open the lobby" }).click();
  await expect(host.getByRole("heading", { name: "Adventure Lobby" })).toBeVisible();
  const code = (await host.getByLabel("Join code", { exact: true }).innerText()).trim();
  const guest = await browser.newPage();
  await guest.goto("/digital/join");
  await guest.getByLabel("Join code").fill(code);
  await guest.getByRole("button", { name: "Join the party" }).click();
  await guest.waitForURL(/\/digital\/lobby\//);
  await guest.getByRole("button", { name: /Rowan/ }).click();
  await guest.getByRole("button", { name: "Ready" }).click();
  await expect(guest.getByRole("button", { name: "Not ready" })).toBeVisible();
  await host.getByRole("button", { name: "Start adventure" }).click();
  await host.waitForURL(/\/digital\/(?!lobby)[0-9a-f-]{8,}/);
  await guest.waitForURL(/\/digital\/(?!lobby)[0-9a-f-]{8,}/);
  await skipIntro(guest);
  await expect(guest.getByRole("main", { name: "Grand Hall battlefield" })).toBeVisible();
  await expect(guest.getByRole("button", { name: /Wild Growth/ })).toHaveCount(0);
  await skipIntro(host);
  await expect(host.getByRole("main", { name: "Grand Hall battlefield" })).toBeVisible();
  await host.getByRole("button", { name: "Travel" }).click();
  await host.getByRole("button", { name: /Library.*1 AP/ }).click();
  await guest.getByRole("button", { name: "Adventure log (L)" }).click();
  await expect(guest.getByText(/enters/).first()).toBeVisible();
  await host.close();
  await guest.close();
});

test("the digital board stays usable on a phone width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await startSolo(page);
  await skipIntro(page);
  await expect(page.getByRole("main", { name: "Grand Hall battlefield" })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow).toBe(false);
  await page.getByRole("button", { name: "Travel" }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: /Library.*1 AP/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main", { name: "Library battlefield" })).toBeVisible();
});

test("past adventures can be deleted from the menu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await startSolo(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Continue" }).click();
  const dialog = page.getByRole("dialog", { name: "Continue" });
  const link = dialog.getByRole("link", { name: /Round 1/ });
  await expect(link).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow).toBe(false);
  const href = await link.getAttribute("href");
  await dialog.getByRole("button", { name: /Delete/ }).click();
  await dialog.getByRole("button", { name: "Keep", exact: true }).click();
  await expect(link).toBeVisible();
  await dialog.getByRole("button", { name: /Delete/ }).click();
  await dialog.getByRole("button", { name: "Delete forever" }).click();
  await expect(page.getByText("No adventure is saved in this browser yet.")).toBeVisible();
  await page.goto(href ?? "/digital/missing");
  await expect(page.getByRole("heading", { name: "The Way Is Barred" })).toBeVisible();
});

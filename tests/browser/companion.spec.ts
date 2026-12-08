import { expect, test, type Page } from "@playwright/test";

async function createLobby(page: Page, players: string) {
  await page.goto("/adventure/new");
  await page.getByLabel("Player count").selectOption(players);
  await page.getByRole("button", { name: "Create the lobby" }).click();
  await expect(page.getByRole("heading", { name: "Lobby" })).toBeVisible();
  return (await page.getByLabel("Game code").innerText()).trim();
}

async function join(page: Page, code: string, role: "player" | "display") {
  await page.goto("/join");
  await page.getByLabel("Game code").fill(code);
  if (role === "display") await page.getByRole("button", { name: "Shared display" }).click();
  await page.getByRole("button", { name: "Join the table" }).click();
  await expect(page.getByRole("heading", { name: "Lobby" })).toBeVisible();
}

test("solo player creates a castle and edits Essence", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createLobby(page, "1");
  await page.getByRole("button", { name: "Orin", exact: true }).click();
  await page.getByRole("button", { name: "Ready" }).click();
  await page.getByRole("button", { name: "Start the adventure" }).click();
  await expect(page.getByRole("heading", { name: "Setup guide" })).toBeVisible();
  await expect(page.getByText("physical Fading tracker", { exact: false }).first()).toBeVisible();
  const begin = page.getByRole("button", { name: "Begin round 1" });
  const box = await begin.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  await begin.click();
  await expect(page.getByRole("heading", { name: "Orin" })).toBeVisible();
  await page.getByLabel("Quick resources").getByRole("button", { name: "essence plus 1" }).click();
  await expect(page.getByLabel("Quick resources").getByText("ESSENCE 3", { exact: true })).toBeVisible();
});

test("three players and a display share one Essence edit", async ({ browser }) => {
  const host = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const second = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const third = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const display = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const hostPage = await host.newPage();
  const secondPage = await second.newPage();
  const thirdPage = await third.newPage();
  const displayPage = await display.newPage();

  const code = await createLobby(hostPage, "3");
  await join(secondPage, code, "player");
  await join(thirdPage, code, "player");
  await join(displayPage, code, "display");

  await hostPage.getByRole("button", { name: "Orin", exact: true }).click();
  await secondPage.getByRole("button", { name: "Rowan", exact: true }).click();
  await thirdPage.getByRole("button", { name: "Mira", exact: true }).click();
  await expect(displayPage.locator("li", { hasText: "Orin · host" })).toBeVisible();
  await expect(displayPage.locator("li", { hasText: "Rowan" })).toBeVisible();
  await expect(displayPage.locator("li", { hasText: "Mira" })).toBeVisible();

  await hostPage.getByRole("button", { name: "Ready" }).click();
  await secondPage.getByRole("button", { name: "Ready" }).click();
  await thirdPage.getByRole("button", { name: "Ready" }).click();
  await hostPage.getByRole("button", { name: "Start the adventure" }).click();
  await expect(hostPage.getByRole("heading", { name: "Setup guide" })).toBeVisible();
  await expect(displayPage.getByRole("heading", { name: "Shared display" })).toBeVisible();

  await hostPage.getByRole("button", { name: "Begin round 1" }).click();
  await secondPage.getByRole("button", { name: "Begin round 1" }).click();
  await thirdPage.getByRole("button", { name: "Begin round 1" }).click();
  await expect(hostPage.getByRole("heading", { name: "Orin" })).toBeVisible();
  await hostPage.getByLabel("Quick resources").getByRole("button", { name: "essence plus 1" }).click();
  await expect(displayPage.locator("li", { hasText: "Orin" }).filter({ hasText: "Essence 3" })).toBeVisible();

  await host.close();
  await second.close();
  await third.close();
  await display.close();
});

test("phone menu controls meet the touch target", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const button = page.getByRole("link", { name: "Create Adventure" });
  const box = await button.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  expect(box?.width).toBeGreaterThanOrEqual(44);
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Create Adventure" })).toBeVisible();
});

import { expect, test, type Page } from "@playwright/test";

async function createLobby(page: Page, players: string, host: "play" | "table" = "table") {
  await page.goto("/adventure/new");
  await expect(page.getByRole("group", { name: "Story" })).toHaveCount(0);
  await expect(page.getByRole("radio", { name: "Random Adventure" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /random/i })).toHaveCount(0);
  await page.getByRole("group", { name: "Player count" }).getByRole("radio", { name: players, exact: true }).check();
  await page.getByRole("group", { name: "Your device" }).getByRole("radio", { name: host === "play" ? "I am playing" : "Table only" }).check();
  if (host === "play") await expect(page.getByRole("group", { name: "Your characters" })).toBeVisible();
  else await expect(page.getByRole("group", { name: "Your characters" })).toHaveCount(0);
  await page.getByRole("button", { name: "Create Lobby" }).click();
  await expect(page.getByRole("heading", { name: "Lobby" })).toBeVisible();
  if (host === "table") await expect(page.getByText("does not take a seat")).toBeVisible();
  return (await page.getByLabel("Game code").innerText()).trim();
}

async function join(page: Page, code: string, role: "player" | "display") {
  await page.goto("/join");
  await page.getByLabel("Game code").fill(code);
  if (role === "display") await page.getByRole("button", { name: "Shared display" }).click();
  await page.getByRole("button", { name: "Join Adventure" }).click();
  await expect(page.getByRole("heading", { name: "Lobby" })).toBeVisible();
}

async function claim(page: Page, name: string) {
  await page.getByRole("button", { name, exact: true }).click();
  await page.getByRole("button", { name: "Confirm Character" }).click();
  await expect(page.getByRole("button", { name: "Character confirmed" })).toBeVisible();
}

test("solo play works on the device that creates the adventure", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createLobby(page, "1", "play");
  await claim(page, "Orin");
  await expect(page.getByRole("img", { name: /QR code for game/ })).toBeVisible();
  await page.getByRole("button", { name: "Ready", exact: true }).click();
  await page.getByRole("button", { name: "Begin Adventure" }).click();
  await expect(page.getByRole("heading", { name: "Setup guide" })).toBeVisible();
  await page.getByRole("button", { name: "Begin round 1" }).click();
  await expect(page.getByRole("heading", { name: "Orin" })).toBeVisible();
  const essence = page.getByRole("group", { name: "Essence", exact: true });
  await essence.getByRole("button", { name: "Essence plus 1" }).click();
  await expect(essence.getByLabel("Essence value")).toHaveText("3");
  await expect(page.getByRole("tab", { name: "Library" })).toHaveCount(0);
  await page.getByRole("tab", { name: "Objectives" }).click();
  await expect(page.getByRole("heading", { name: "Objectives" })).toBeVisible();
  await expect(page.getByText("The final chamber stays locked until that goal is met.")).toBeVisible();
  await page.getByRole("tab", { name: "Combat" }).click();
  await expect(page.getByRole("tab", { name: "This room" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "All enemies" })).toBeVisible();
  await page.getByRole("tab", { name: "All enemies" }).click();
  await expect(page.getByRole("heading", { name: "All Enemies" })).toBeVisible();
  await page.getByRole("tab", { name: "Castle" }).click();
  await expect(page.getByRole("heading", { name: "Grand Hall" })).toBeVisible();
  await expect(page.getByText("To restore this room")).toBeVisible();
  await expect(page.getByText("Defeat every enemy here.")).toBeVisible();
  await expect(page.getByText(/The move spends 1 AP/)).toBeVisible();
});

test("a joining player takes the only seat and edits Essence", async ({ browser }) => {
  const table = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const player = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const tablePage = await table.newPage();
  const playerPage = await player.newPage();
  const code = await createLobby(tablePage, "1");
  await expect(tablePage.getByRole("button", { name: "Orin", exact: true })).toHaveCount(0);
  await join(playerPage, code, "player");
  await claim(playerPage, "Orin");
  await playerPage.getByRole("button", { name: "Ready", exact: true }).click();
  await tablePage.getByRole("button", { name: "Begin Adventure" }).click();
  await expect(tablePage.getByRole("heading", { name: "Setup guide" })).toBeVisible();
  await expect(tablePage.getByText("physical Fading tracker", { exact: false }).first()).toBeVisible();
  await expect(tablePage.getByRole("button", { name: "Begin round 1" })).toHaveCount(0);
  const begin = playerPage.getByRole("button", { name: "Begin round 1" });
  const box = await begin.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  await begin.click();
  await expect(playerPage.getByRole("heading", { name: "Orin" })).toBeVisible();
  const essence = playerPage.getByRole("group", { name: "Essence", exact: true });
  await essence.getByRole("button", { name: "Essence plus 1" }).click();
  await expect(essence.getByLabel("Essence value")).toHaveText("3");
  await table.close();
  await player.close();
});

test("three joining players and a display share one Essence edit", async ({ browser }) => {
  const host = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const first = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const second = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const third = await browser.newContext({ viewport: { width: 1100, height: 800 } });
  const display = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const hostPage = await host.newPage();
  const firstPage = await first.newPage();
  const secondPage = await second.newPage();
  const thirdPage = await third.newPage();
  const displayPage = await display.newPage();

  const code = await createLobby(hostPage, "3");
  await join(firstPage, code, "player");
  await join(secondPage, code, "player");
  await join(thirdPage, code, "player");
  await join(displayPage, code, "display");

  await claim(firstPage, "Orin");
  await claim(secondPage, "Rowan");
  await claim(thirdPage, "Mira");
  await expect(secondPage.getByRole("button", { name: "Orin", exact: true })).toBeDisabled();
  await expect(displayPage.locator("li", { hasText: "Orin" })).toBeVisible();
  await expect(displayPage.locator("li", { hasText: "Rowan" })).toBeVisible();
  await expect(displayPage.locator("li", { hasText: "Mira" })).toBeVisible();
  await expect(hostPage.getByRole("list", { name: "Party" }).locator("li")).toHaveCount(3);

  await firstPage.getByRole("button", { name: "Ready", exact: true }).click();
  await secondPage.getByRole("button", { name: "Ready", exact: true }).click();
  await thirdPage.getByRole("button", { name: "Ready", exact: true }).click();
  await hostPage.getByRole("button", { name: "Begin Adventure" }).click();
  await expect(hostPage.getByRole("heading", { name: "Setup guide" })).toBeVisible();
  await expect(displayPage.getByRole("heading", { name: "Castle Display" })).toBeVisible();

  await firstPage.getByRole("button", { name: "Begin round 1" }).click();
  await secondPage.getByRole("button", { name: "Begin round 1" }).click();
  await thirdPage.getByRole("button", { name: "Begin round 1" }).click();
  await expect(firstPage.getByRole("heading", { name: "Orin" })).toBeVisible();
  await firstPage.getByRole("group", { name: "Essence", exact: true }).getByRole("button", { name: "Essence plus 1" }).click();
  await expect(displayPage.locator("li", { hasText: "Orin" }).filter({ hasText: "Essence 3" })).toBeVisible();

  await host.close();
  await first.close();
  await second.close();
  await third.close();
  await display.close();
});

test("six players and a shared display stay on one adventure", async ({ browser }) => {
  test.setTimeout(120_000);
  const host = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const hostPage = await host.newPage();
  const code = await createLobby(hostPage, "6");
  const names = ["Orin", "Rowan", "Mira", "Tilly", "White Prince", "Old Stranger"];
  const seats = [];
  for (const name of names) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const seat = await context.newPage();
    await join(seat, code, "player");
    await claim(seat, name);
    seats.push({ context, seat });
  }
  const display = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const displayPage = await display.newPage();
  await join(displayPage, code, "display");
  await expect(hostPage.getByRole("list", { name: "Party" }).locator("li")).toHaveCount(6);
  for (const seat of seats) await seat.seat.getByRole("button", { name: "Ready", exact: true }).click();
  await hostPage.getByRole("button", { name: "Begin Adventure" }).click();
  await expect(displayPage.getByRole("heading", { name: "Castle Display" })).toBeVisible();
  await expect(displayPage.getByRole("button", { name: "Essence plus 1" })).toHaveCount(0);
  await expect(displayPage.getByRole("button", { name: "Fullscreen" })).toBeVisible();
  await host.close();
  await display.close();
  for (const seat of seats) await seat.context.close();
});

test("a player can join after the adventure begins", async ({ browser }) => {
  const host = await browser.newContext();
  const hostPage = await host.newPage();
  const code = await createLobby(hostPage, "2", "play");
  await claim(hostPage, "Orin");
  await hostPage.getByRole("button", { name: "Ready", exact: true }).click();
  await expect(hostPage.getByText("Empty seats can still join with the code.")).toBeVisible();
  await hostPage.getByRole("button", { name: "Begin Adventure" }).click();
  await expect(hostPage.getByRole("heading", { name: "Setup guide" })).toBeVisible();
  const guest = await browser.newContext();
  const guestPage = await guest.newPage();
  await guestPage.goto("/join");
  await guestPage.getByLabel("Game code").fill(code);
  await guestPage.getByRole("button", { name: "Join Adventure" }).click();
  await expect(guestPage.getByRole("heading", { name: "Choose Your Character" })).toBeVisible();
  await guestPage.getByRole("button", { name: "Rowan", exact: true }).click();
  await guestPage.getByRole("button", { name: "Confirm Character" }).click();
  await expect(guestPage.getByRole("heading", { name: "Setup guide" })).toBeVisible();
  await expect(guestPage.getByRole("button", { name: "Begin round 1" })).toBeVisible();
  await host.close();
  await guest.close();
});

test("a playing host can choose how many characters this device plays", async ({ page }) => {
  await page.goto("/adventure/new");
  await page.getByRole("group", { name: "Your device" }).getByRole("radio", { name: "I am playing" }).check();
  const characters = page.getByRole("group", { name: "Your characters" });
  await expect(characters.getByRole("radio")).toHaveCount(3);
  await characters.getByRole("radio", { name: "2", exact: true }).check();
  await page.getByRole("group", { name: "Player count" }).getByRole("radio", { name: "2", exact: true }).check();
  await expect(characters.getByRole("radio")).toHaveCount(2);
  await expect(characters.getByRole("radio", { name: "2", exact: true })).toBeChecked();
  await page.getByRole("group", { name: "Player count" }).getByRole("radio", { name: "3", exact: true }).check();
  await characters.getByRole("radio", { name: "2", exact: true }).check();
  await page.getByRole("button", { name: "Create Lobby" }).click();
  await expect(page.getByRole("heading", { name: "Lobby" })).toBeVisible();
  const seats = page.getByRole("tablist", { name: "Your characters" });
  await expect(seats.getByRole("tab", { name: "Seat 1" })).toBeVisible();
  await expect(seats.getByRole("tab", { name: "Seat 2" })).toBeVisible();
  await claim(page, "Orin");
  await seats.getByRole("tab", { name: "Seat 2" }).click();
  await expect(seats.getByRole("tab", { name: "Seat 2" })).toHaveAttribute("aria-selected", "true");
  await claim(page, "Rowan");
  await page.getByRole("button", { name: "Ready", exact: true }).click();
  await expect(page.getByText("You can begin now.")).toBeVisible();
  await page.getByRole("button", { name: "Begin Adventure" }).click();
  await expect(page.getByRole("heading", { name: "Setup guide" })).toBeVisible();
  await page.getByRole("button", { name: "Begin round 1" }).click();
  await expect(page.getByRole("heading", { name: "Rowan" })).toBeVisible();
  await page.getByRole("tab", { name: "Orin" }).click();
  await expect(page.getByRole("heading", { name: "Orin" })).toBeVisible();
});

test("phone menu controls meet the touch target", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const button = page.getByRole("link", { name: "Tabletop companion" });
  const box = await button.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  expect(box?.width).toBeGreaterThanOrEqual(44);
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Create Adventure" })).toBeVisible();
});

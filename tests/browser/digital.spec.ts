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
  const hud = page.locator(".hero-hud");
  await expect(hud.getByRole("img", { name: /\d+ AP/ })).toBeVisible();
  await expect(hud.getByRole("img", { name: /\d+ Mana/ })).toBeVisible();
  const clipped = await hud.evaluate((node) => node.scrollWidth > node.clientWidth + 2 || node.scrollHeight > node.clientHeight + 4);
  expect(clipped).toBe(false);
});

test("ending a turn does not open the Library, and the Library can be opened and closed", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await startSolo(page);
  await skipIntro(page);
  const end = page.getByRole("button", { name: /End turn|End anyway/ });
  await end.click();
  if (await page.getByRole("button", { name: "End anyway?" }).isVisible()) await page.getByRole("button", { name: "End anyway?" }).click();
  await expect(page.getByRole("dialog", { name: "The Library" })).toHaveCount(0);
  await expect(page.getByRole("main", { name: "Grand Hall battlefield" })).toBeVisible();
  await page.getByRole("button", { name: "Travel" }).click();
  await page.getByRole("button", { name: /Library.*1 AP/ }).click();
  await page.getByRole("button", { name: "Restore room" }).click();
  await page.getByRole("button", { name: "Open Library" }).click();
  const library = page.getByRole("dialog", { name: "The Library" });
  await expect(library).toBeVisible();
  await expect(library.getByRole("button", { name: "Back" })).toBeVisible();
  await library.getByRole("button", { name: "Back" }).click();
  await expect(library).toHaveCount(0);
  await expect(page.getByRole("main", { name: "Library battlefield" })).toBeVisible();
  await expect(page.getByRole("button", { name: "End turn" })).toBeEnabled();
  const hud = page.locator(".hero-hud");
  await expect(hud.getByRole("img", { name: /\d+ AP/ })).toBeVisible();
  const clipped = await hud.evaluate((node) => node.scrollWidth > node.clientWidth + 2 || node.scrollHeight > node.clientHeight + 4);
  expect(clipped).toBe(false);
  await page.getByRole("button", { name: "Travel" }).click();
  const map = page.getByRole("dialog", { name: "Castle map" });
  const doors = map.getByRole("button", { name: /Travel for 1 AP/ });
  const labels = await doors.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label") ?? ""));
  const index = labels.findIndex((label) => !/Library|Grand Hall/.test(label));
  expect(index).toBeGreaterThanOrEqual(0);
  await doors.nth(index).click();
  await expect(page.getByRole("dialog", { name: "The Library" })).toHaveCount(0);
  const fightEnd = page.getByRole("button", { name: /End turn|End anyway/ });
  await fightEnd.click();
  if (await page.getByRole("button", { name: "End anyway?" }).isVisible()) await page.getByRole("button", { name: "End anyway?" }).click();
  await expect(page.getByRole("dialog", { name: "The Library" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /End turn|Strike/ }).first()).toBeVisible();
  await expect(page.locator(".hero-hud").getByRole("img", { name: /\d+ AP/ })).toBeVisible();
});

test("codex, characters, and the book use one panel and the named cosmetics", async ({ page }) => {
  for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/digital/codex");
    const tabs = page.locator(".codex-tabs");
    const body = page.locator(".codex-body");
    await expect(tabs).toBeVisible();
    await expect(body).toBeVisible();
    const before = await body.innerText();
    const tabBox = await tabs.boundingBox();
    const bodyBox = await body.boundingBox();
    expect(bodyBox && tabBox && bodyBox.y >= tabBox.y + tabBox.height - 4).toBeTruthy();
    await page.getByRole("button", { name: "Cards" }).click();
    await expect(body).not.toHaveText(before);
    expect(await page.locator(".codex-body").count()).toBe(1);
    await page.goto("/characters");
    const roster = page.locator(".chars-roster");
    const portrait = page.locator(".chars-portrait");
    await expect(portrait).toBeVisible();
    const rosterBox = await roster.boundingBox();
    const portraitBox = await portrait.boundingBox();
    expect(portraitBox && rosterBox && portraitBox.y > rosterBox.y).toBeTruthy();
    const preview = await page.locator(".chars-preview").boundingBox();
    if (portraitBox && preview) expect(Math.abs(portraitBox.x + portraitBox.width / 2 - (preview.x + preview.width / 2))).toBeLessThan(24);
    await page.goto("/profile");
    await page.getByRole("button", { name: "Customization" }).click();
    await expect(page.getByText("Orin portrait", { exact: true })).toBeVisible();
    await expect(page.getByText("Orin Seedling", { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/Original portrait|Original emblem/i)).toHaveCount(0);
  }
});

async function chooseTilly(page: Page) {
  await page.goto("/digital");
  await page.getByRole("button", { name: /Orin/ }).click();
  await page.getByRole("button", { name: /Tilly/ }).click();
  await expect(page.getByRole("button", { name: /Tilly/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /Orin/ })).toHaveAttribute("aria-pressed", "false");
}

async function enterLibrary(page: Page) {
  await skipIntro(page);
  await page.getByRole("button", { name: "Travel" }).click();
  await page.getByRole("button", { name: /Library.*1 AP/ }).click();
  await expect(page.getByRole("main", { name: "Library battlefield" })).toBeVisible();
}

test("a normal Tilly game can leave the Library and see room actions", async ({ page }) => {
  for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await chooseTilly(page);
    await page.getByRole("button", { name: "Length" }).click();
    await expect(page.getByRole("radio", { name: /Skirmish/ })).toContainText("No treasure rooms");
    await expect(page.getByRole("radio", { name: /Adventure 10/ })).toContainText("Clear the elite");
    await page.getByRole("button", { name: "Overview" }).click();
    await expect(page.getByText("No treasure rooms")).toBeVisible();
    await page.getByRole("button", { name: "Enter the castle" }).click();
    await page.waitForURL(/\/digital\/[0-9a-f-]+/);
    await enterLibrary(page);
    await page.getByRole("button", { name: "Open Library" }).click();
    const library = page.getByRole("dialog", { name: "The Library" });
    await expect(library).toBeVisible();
    await library.getByRole("button", { name: /Leave the Library/ }).click();
    await expect(library).toHaveCount(0);
    await expect(page.getByRole("main", { name: "Library battlefield" })).toBeVisible();
    await expect(page.getByRole("button", { name: "End turn" })).toBeEnabled();
    await expect(page.getByRole("button", { name: /Restore room/ })).toBeEnabled();
    const extract = page.getByRole("button", { name: /Extract Essence/ });
    const recover = page.getByRole("button", { name: /^Recover/ });
    await expect(extract).toBeDisabled();
    await expect(recover).toBeDisabled();
    await expect(extract).toContainText("Artificer's Collection");
    await expect(recover).toContainText("Artificer's Collection");
    await page.getByRole("button", { name: /Belongings/ }).click();
    const belongings = page.getByRole("dialog", { name: "Belongings" });
    await expect(belongings.getByText("Buy gear from the Library shelves")).toBeVisible();
    await expect(belongings.getByText("Harmony is not equipment")).toBeVisible();
    await expect(belongings.getByText("2, 3, 5, and 6")).toBeVisible();
    await belongings.getByRole("button", { name: "Close" }).click();
  }
});

test("Artificer's Collection offers Restore, Recover, and Extract in a normal game", async ({ page }) => {
  for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await chooseTilly(page);
    await page.getByRole("button", { name: "Collections" }).click();
    await page.getByRole("radio", { name: /Artificer's Collection/ }).click();
    await page.getByRole("button", { name: "Length" }).click();
    await page.getByRole("radio", { name: /Adventure 10/ }).click();
    await page.getByRole("button", { name: "Overview" }).click();
    await expect(page.getByText("Clear the elite")).toBeVisible();
    await page.getByRole("button", { name: "Enter the castle" }).click();
    await page.waitForURL(/\/digital\/[0-9a-f-]+/);
    await enterLibrary(page);
    await expect(page.getByRole("button", { name: /Restore room/ })).toBeEnabled();
    await expect(page.getByRole("button", { name: /Extract Essence/ })).toBeEnabled();
    await expect(page.getByRole("button", { name: /^Recover/ })).toBeEnabled();
  }
});

test("Practice can leave the Library and keep playing", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await chooseTilly(page);
  await page.getByRole("button", { name: "Overview" }).click();
  await page.getByRole("button", { name: "Practice" }).click();
  await page.waitForURL(/\/digital\/[0-9a-f-]+/);
  await enterLibrary(page);
  await page.getByRole("button", { name: "Open Library" }).click();
  await page.getByRole("button", { name: /Leave the Library/ }).click();
  await expect(page.getByRole("dialog", { name: "The Library" })).toHaveCount(0);
  await expect(page.getByRole("main", { name: "Library battlefield" })).toBeVisible();
  await expect(page.getByRole("button", { name: "End turn" })).toBeEnabled();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("button", { name: /Restore room/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "End turn" })).toBeEnabled();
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

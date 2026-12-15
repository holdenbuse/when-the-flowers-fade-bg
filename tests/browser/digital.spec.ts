import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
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
  test.setTimeout(120_000);
  for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await chooseTilly(page);
    await page.getByRole("button", { name: "Length" }).click();
    const skirmish = page.getByRole("radio", { name: /Skirmish/ });
    await expect(skirmish).toContainText("8 castle rooms");
    await expect(skirmish).toContainText("A treasury offers two treasures");
    const adventure = page.getByRole("radio", { name: /Adventure/ });
    await expect(adventure).toContainText("20 castle rooms");
    await expect(adventure).toContainText("Clear the elite");
    await page.getByRole("button", { name: "Overview" }).click();
    await expect(page.getByText("8 rooms. Restore 2")).toBeVisible();
    await expect(page.getByText("A treasury offers two treasures")).toBeVisible();
    await page.getByRole("button", { name: "Enter the castle" }).click();
    await page.waitForURL(/\/digital\/[0-9a-f-]+/);
    await enterLibrary(page);
    await page.getByRole("button", { name: "Open Library" }).click();
    const library = page.getByRole("dialog", { name: "The Library" });
    await expect(library).toBeVisible();
    if (viewport.width >= 800) {
      await library.getByRole("button", { name: /Review purchase/ }).first().click();
      const purchase = page.getByRole("dialog", { name: /Inspect / });
      await expect(purchase.getByText("Before confirm, your deck is unchanged.")).toBeVisible();
      await purchase.getByRole("button", { name: "Close" }).evaluate((button) => (button as HTMLButtonElement).click());
      await expect(purchase).toHaveCount(0);
      await library.getByRole("button", { name: /Review evolution/ }).first().evaluate((button) => (button as HTMLButtonElement).click());
      const evolution = page.getByRole("dialog", { name: /Inspect / });
      await expect(evolution.getByText(/After confirm:/)).toBeVisible();
      await expect(evolution.getByRole("button", { name: /Unavailable/ })).toBeVisible();
      await evolution.getByRole("button", { name: "Close" }).evaluate((button) => (button as HTMLButtonElement).click());
      await expect(evolution).toHaveCount(0);
    }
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
    const adventure = page.getByRole("radio", { name: /Adventure/ });
    await expect(adventure).toContainText("20 castle rooms");
    await adventure.click();
    await page.getByRole("button", { name: "Overview" }).click();
    await expect(page.getByText("20 rooms. Restore 8")).toBeVisible();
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

async function noOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow).toBe(false);
}

test("keyboard travel reaches the Library, and both heroes remain after reload", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/digital");
  await page.getByRole("button", { name: /Tilly/ }).click();
  await expect(page.getByRole("button", { name: /Orin/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /Tilly/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Overview" }).click();
  await page.getByRole("button", { name: "Enter the castle" }).click();
  await page.waitForURL(/\/digital\/[0-9a-f-]+/);
  await skipIntro(page);
  await expect(page.getByRole("button", { name: "Act as Orin" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Act as Mira" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Act as Tilly" })).toBeVisible();
  await page.keyboard.press("1");
  await expect(page.locator(".hand-slot.is-selected")).toHaveCount(1);
  await page.keyboard.press("m");
  const library = page.getByRole("button", { name: /Library\..*Travel for 1 AP/ });
  await library.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main", { name: "Library battlefield" })).toBeVisible();
  const still = page.evaluate(() => getComputedStyle(document.body).animationName);
  expect(await still).toBe("none");
  await page.reload();
  await expect(page.getByRole("button", { name: "Act as Orin" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Act as Tilly" })).toBeVisible();
  await expect(page.getByRole("main", { name: "Library battlefield" })).toBeVisible();
});

test("Harmony confirm credits only the acting hero", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/digital");
  const created = await page.request.post("/api/digital/sessions", {
    data: { chamber: { heroes: ["orin"], enemies: [{ defId: "N01", hp: 6 }], resources: { harmony: 6 } } },
  });
  expect(created.ok(), await created.text()).toBeTruthy();
  const body = await created.json() as { id: string };
  await page.goto(`/digital/${body.id}`);
  await skipIntro(page);
  await page.getByRole("button", { name: /Belongings/ }).click();
  const belongings = page.getByRole("dialog", { name: "Belongings" });
  await belongings.getByRole("button", { name: /Shared ward/ }).click();
  const confirm = belongings.getByRole("group", { name: "Confirm spending 2 Harmony" });
  await expect(confirm.getByText(/credited 2 Essence/)).toBeVisible();
  await expect(confirm.getByText("No other hero receives it.")).toBeVisible();
  await confirm.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByRole("region", { name: "Harmony" }).getByRole("meter", { name: "Harmony 4 of 6" })).toBeVisible();
  await belongings.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Adventure log (L)" }).click();
  await expect(page.getByText("Orin is credited 2 Essence for spending 2 Harmony.")).toBeVisible();
});

test("practice and a custom setup explain why the Book stays closed", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/digital");
  await page.getByRole("button", { name: "Overview" }).click();
  await page.getByRole("button", { name: "Practice" }).click();
  await page.waitForURL(/\/digital\/[0-9a-f-]+/);
  await skipIntro(page);
  await page.keyboard.press("Escape");
  await page.getByRole("dialog", { name: "Paused menu" }).getByRole("button", { name: "Surrender" }).click();
  const surrender = page.getByRole("dialog", { name: "Surrender?" });
  await expect(surrender.getByText("This ends the lesson. It is not written into the Book of Memories.")).toBeVisible();
  await surrender.getByRole("button", { name: "Surrender" }).click();
  await expect(page.getByRole("heading", { name: "The Flowers Fade" })).toBeVisible();
  await expect(page.getByText("Practice stays on this table. It is not written into the Book of Memories.")).toBeVisible();
  await expect(page.getByText("No experience was awarded for this adventure.")).toHaveCount(0);

  const custom = await page.request.post("/api/digital/sessions", {
    data: {
      adventure: {
        heroes: ["orin"],
        settings: { difficulty: 2, complexity: 2, durationRooms: 6 },
        modifiers: ["perfect-harmony"],
        advancedMagic: true,
      },
    },
  });
  expect(custom.ok(), await custom.text()).toBeTruthy();
  const customBody = await custom.json() as { id: string };
  await page.goto(`/digital/${customBody.id}`);
  await skipIntro(page);
  await page.keyboard.press("Escape");
  await page.getByRole("dialog", { name: "Paused menu" }).getByRole("button", { name: "Surrender" }).click();
  const customSurrender = page.getByRole("dialog", { name: "Surrender?" });
  await expect(customSurrender.getByText("The Book of Memories does not record it. A separate note is kept.")).toBeVisible();
  await customSurrender.getByRole("button", { name: "Surrender" }).click();
  await expect(page.getByText("The Book of Memories does not record this setup. A separate note is kept with the adventure.")).toBeVisible();
});

test("a real boss fight ends in a qualifying victory that both heroes keep", async ({ page }) => {
  test.setTimeout(180_000);
  execFileSync("npx", ["vitest", "run", "tests/digital/boss-approach.test.ts"], { stdio: "pipe" });
  const fixture = JSON.parse(readFileSync("/tmp/boss-approach.json", "utf8")) as {
    seed: string;
    settings: { difficulty: number; complexity: number; durationRooms: number };
    heroes: string[];
    approach: { command: Record<string, unknown>; seatId: string }[];
    rest: { command: Record<string, unknown>; seatId: string }[];
  };
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/digital");
  const created = await page.request.post("/api/digital/sessions", {
    data: { settings: fixture.settings, heroes: fixture.heroes, seed: fixture.seed },
  });
  expect(created.ok(), await created.text()).toBeTruthy();
  const body = await created.json() as { id: string };
  for (const step of fixture.approach) {
    const response = await page.request.post(`/api/digital/sessions/${body.id}/commands`, { data: step });
    expect(response.ok(), `${step.command.type}: ${await response.text()}`).toBeTruthy();
  }
  await page.goto(`/digital/${body.id}`);
  await skipIntro(page);
  await expect(page.getByRole("main", { name: "Final Chamber battlefield" })).toBeVisible();
  const boss = page.getByRole("button", { name: /, boss,/ });
  await expect(boss).toBeVisible();
  for (const viewport of [{ width: 1280, height: 900 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await expect(boss).toBeVisible();
    await noOverflow(page);
    const motion = await page.evaluate(() => getComputedStyle(document.body).animationName);
    expect(motion).toBe("none");
  }
  for (const step of fixture.rest) {
    const response = await page.request.post(`/api/digital/sessions/${body.id}/commands`, { data: step });
    expect(response.ok(), `${step.command.type}: ${await response.text()}`).toBeTruthy();
  }
  await expect(page.getByRole("heading", { name: "Victory" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("The final chamber is cleared.")).toBeVisible();
  await expect(page.getByText(/Account XP/)).toBeVisible();
  await expect(page.getByText("No experience was awarded for this adventure.")).toHaveCount(0);
  const heroes = page.locator(".results-heroes");
  await expect(heroes.getByText("Orin", { exact: true })).toBeVisible();
  await expect(heroes.getByText("Mira", { exact: true })).toBeVisible();
  await expect(page.locator(".book-list li").filter({ hasText: "orin" })).toContainText("XP");
  await expect(page.locator(".book-list li").filter({ hasText: "mira" })).toContainText("XP");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Victory" })).toBeVisible();
  await expect(page.locator(".results-heroes").getByText("Orin", { exact: true })).toBeVisible();
  await expect(page.locator(".results-heroes").getByText("Mira", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Book of Memories" }).click();
  const mastery = page.getByRole("list", { name: "Character mastery" });
  await expect(mastery.locator("li").filter({ hasText: "Orin" })).toContainText("1 victory");
  await expect(mastery.locator("li").filter({ hasText: "Mira" })).toContainText("1 victory");
  await page.reload();
  const reloaded = page.getByRole("list", { name: "Character mastery" });
  await expect(reloaded.locator("li").filter({ hasText: "Orin" })).toContainText("1 victory");
  await expect(reloaded.locator("li").filter({ hasText: "Mira" })).toContainText("1 victory");
  for (const viewport of [{ width: 1280, height: 900 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await noOverflow(page);
  }
});

type ScriptStep = { command: Record<string, unknown>; seatId: string };

async function replay(page: Page, id: string, steps: ScriptStep[]) {
  for (const step of steps) {
    const response = await page.request.post(`/api/digital/sessions/${id}/commands`, { data: step });
    expect(response.ok(), `${String(step.command.type)}: ${await response.text()}`).toBeTruthy();
  }
}

async function createSession(page: Page, data: Record<string, unknown>) {
  const created = await page.request.post("/api/digital/sessions", { data });
  expect(created.ok(), await created.text()).toBeTruthy();
  return (await created.json() as { id: string }).id;
}

test("a confirmed Library purchase and evolution change the deck and survive reload", async ({ page }) => {
  test.setTimeout(180_000);
  execFileSync("npx", ["vitest", "run", "tests/digital/browser-paths.test.ts"], { stdio: "pipe" });
  const fixture = JSON.parse(readFileSync("/tmp/browser-paths.json", "utf8")) as {
    library: {
      adventure: Record<string, unknown>;
      steps: ScriptStep[];
      purchaseName: string;
      evolutionName: string;
      replacesName: string;
      essenceBefore: number;
      essenceAfterPurchase: number;
      essenceAfterEvolution: number;
      handAfter: number;
      deckAfter: number;
      discardAfter: number;
    };
  };
  const library = fixture.library;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 900 });
  const id = await createSession(page, { adventure: library.adventure });
  await replay(page, id, library.steps);
  await page.goto(`/digital/${id}`);
  await skipIntro(page);
  await expect(page.getByRole("main", { name: "Library battlefield" })).toBeVisible();
  await page.getByRole("button", { name: "Open Library" }).click();
  const shelves = page.getByRole("dialog", { name: "The Library" });
  await expect(shelves.getByLabel(`${library.essenceBefore} Essence, 0 of 2 purchases used`)).toBeVisible();
  await shelves.getByRole("button", { name: new RegExp(`${library.purchaseName}, ${2} Essence`) }).click();
  const purchase = page.getByRole("dialog", { name: new RegExp(`Inspect ${library.purchaseName}`) });
  await expect(purchase.getByText("Before confirm, your deck is unchanged.")).toBeVisible();
  const confirmPurchase = purchase.getByRole("button", { name: /Confirm purchase/ });
  await confirmPurchase.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Added to your deck")).toBeVisible();
  await expect(page.getByText("Added to your deck")).toHaveCount(0);
  await expect(shelves.getByLabel(`${library.essenceAfterPurchase} Essence, 1 of 2 purchases used`)).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await noOverflow(page);
  await shelves.getByRole("button", { name: new RegExp(`${library.evolutionName}, 3 Essence`) }).click();
  const evolution = page.getByRole("dialog", { name: new RegExp(`Inspect ${library.evolutionName}`) });
  await expect(evolution.getByText(new RegExp(`After confirm:.*${library.evolutionName}`))).toBeVisible();
  await expect(evolution.getByText(library.replacesName).first()).toBeVisible();
  await evolution.getByRole("button", { name: /Confirm evolution/ }).click();
  await expect(evolution).toHaveCount(0);
  await expect(shelves.getByLabel(`${library.essenceAfterEvolution} Essence, 2 of 2 purchases used`)).toBeVisible();
  await shelves.getByRole("tab", { name: "Your hand" }).click();
  await expect(shelves.getByText(`Hand ${library.handAfter}, deck ${library.deckAfter}, discard ${library.discardAfter}`)).toBeVisible();
  await shelves.getByRole("button", { name: "Leave the Library" }).click();
  await page.getByRole("button", { name: "Adventure log (L)" }).click();
  await expect(page.getByText(new RegExp(`buys ${library.purchaseName}`))).toBeVisible();
  await expect(page.getByText(new RegExp(`${library.evolutionName} replaces ${library.replacesName}`))).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Open Library" }).click();
  const again = page.getByRole("dialog", { name: "The Library" });
  await expect(again.getByLabel(`${library.essenceAfterEvolution} Essence, 2 of 2 purchases used`)).toBeVisible();
  await again.getByRole("tab", { name: "Your hand" }).click();
  await expect(again.getByText(`Hand ${library.handAfter}, deck ${library.deckAfter}, discard ${library.discardAfter}`)).toBeVisible();
  for (const viewport of [{ width: 1280, height: 900 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await noOverflow(page);
    const motion = await page.evaluate(() => getComputedStyle(document.body).animationName);
    expect(motion).toBe("none");
  }
});

test("an Endless defeat is kept on the castle record", async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/profile");
  const before = page.locator(".book-stat-block", { has: page.getByRole("heading", { name: "Castle record" }) });
  await expect(before.getByText("Endless best", { exact: true })).toBeVisible();
  const id = await createSession(page, {
    endless: { heroes: ["orin"], settings: { difficulty: 1, complexity: 1, durationRooms: 4 }, seed: "endless-book-1" },
  });
  await page.goto(`/digital/${id}`);
  await skipIntro(page);
  await expect(page.getByRole("main", { name: "Floor 1 battlefield" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Finish" })).toHaveCount(0);
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await noOverflow(page);
  }
  await page.keyboard.press("Escape");
  const menu = page.getByRole("dialog", { name: "Paused menu" });
  await expect(menu.getByText(/Floor 1/)).toBeVisible();
  await menu.getByRole("button", { name: "Surrender" }).click();
  const surrender = page.getByRole("dialog", { name: "Surrender?" });
  await expect(surrender.getByText("This ends the climb. A higher floor is kept in the Book of Memories.")).toBeVisible();
  await surrender.getByRole("button", { name: "Surrender" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "The Flowers Fade" })).toBeVisible();
  await expect(page.getByText("Endless floor 1. A higher floor is kept in the Book of Memories. It does not change the next fight.")).toBeVisible();
  await expect(page.getByText(/Account XP/)).toHaveCount(0);
  await page.getByRole("link", { name: "Book of Memories" }).click();
  const record = page.locator(".book-stat-block", { has: page.getByRole("heading", { name: "Castle record" }) });
  await expect(record.getByText("Floor 1", { exact: true })).toBeVisible();
  await page.reload();
  const kept = page.locator(".book-stat-block", { has: page.getByRole("heading", { name: "Castle record" }) });
  await expect(kept.getByText("Floor 1", { exact: true })).toBeVisible();
  for (const viewport of [{ width: 1280, height: 900 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await noOverflow(page);
  }
});

test("a ready signature and a two-seat fusion appear only while Advanced Magic is on", async ({ page }) => {
  test.setTimeout(180_000);
  execFileSync("npx", ["vitest", "run", "tests/digital/browser-paths.test.ts"], { stdio: "pipe" });
  const fixture = JSON.parse(readFileSync("/tmp/browser-paths.json", "utf8")) as {
    magicOn: { adventure: Record<string, unknown>; steps: ScriptStep[] };
    magicOff: { adventure: Record<string, unknown>; steps: ScriptStep[] };
  };
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 900 });
  const quietId = await createSession(page, { adventure: fixture.magicOff.adventure });
  await replay(page, quietId, fixture.magicOff.steps);
  await page.goto(`/digital/${quietId}`);
  await skipIntro(page);
  await expect(page.getByRole("button", { name: "Strike" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Signature" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Agree" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Fusion/ })).toHaveCount(0);
  await expect(page.getByText(/Signature \d of 3|Your signature is ready/)).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await noOverflow(page);
  await expect(page.getByRole("button", { name: "Signature" })).toHaveCount(0);

  await page.setViewportSize({ width: 1280, height: 900 });
  const id = await createSession(page, { adventure: fixture.magicOn.adventure });
  await replay(page, id, fixture.magicOn.steps);
  await page.goto(`/digital/${id}`);
  await skipIntro(page);
  await expect(page.getByText("Your signature is ready.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Signature" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Bloom Lens/ })).toBeVisible();
  for (const viewport of [{ width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    await page.setViewportSize(viewport);
    await noOverflow(page);
    await expect(page.getByRole("button", { name: "Signature" })).toBeVisible();
  }
  await page.getByRole("button", { name: "Signature" }).click();
  await page.getByRole("button", { name: "Act as Rowan" }).click();
  await page.getByRole("button", { name: "Agree" }).click();
  await page.getByRole("button", { name: "Adventure log (L)" }).click();
  await expect(page.getByText(/blooms for 4/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Signature" })).toHaveCount(0);
  await page.getByRole("button", { name: /Bloom Lens/ }).click();
  await page.getByRole("button", { name: "Act as Orin" }).click();
  await page.getByRole("button", { name: /Bloom Lens/ }).click();
  await page.getByRole("button", { name: "Adventure log (L)" }).click();
  await expect(page.getByText("Bloom Lens. Each pays 1 Essence. Deal 3 and apply 1 Growth, once.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /Bloom Lens/ })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Signature" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Fusion/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Adventure log (L)" }).click();
  await expect(page.getByText(/blooms for 4/)).toBeVisible();
});

test("a finished Training Chamber stays out of the Book", async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/profile");
  const mastery = page.getByRole("list", { name: "Character mastery" });
  const orinBefore = (await mastery.locator("li").filter({ hasText: "Orin" }).innerText()).replace(/\s+/g, " ");
  await page.goto("/digital");
  await page.getByRole("button", { name: "Training Chamber" }).click();
  await expect(page.getByRole("heading", { name: "Build a practice fight" })).toBeVisible();
  await page.getByLabel("Lesson").selectOption("custom");
  await page.getByRole("spinbutton", { name: "HP", exact: true }).fill("1");
  await page.setViewportSize({ width: 390, height: 844 });
  await noOverflow(page);
  await page.getByRole("button", { name: "Start the chamber" }).click();
  await page.waitForURL(/\/digital\/[0-9a-f-]+/);
  await skipIntro(page);
  await expect(page.getByRole("main", { name: "Training Chamber battlefield" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Signature" })).toHaveCount(0);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole("button", { name: "Strike" }).click();
  await expect(page.getByRole("heading", { name: "Victory" })).toBeVisible();
  await expect(page.getByText("The training fight is cleared.")).toBeVisible();
  await expect(page.getByText("Practice is not written into the Book of Memories.")).toBeVisible();
  await expect(page.getByText(/Account XP/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Restart the chamber" })).toBeVisible();
  for (const viewport of [{ width: 1280, height: 900 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await noOverflow(page);
  }
  await page.reload();
  await expect(page.getByRole("heading", { name: "Victory" })).toBeVisible();
  await expect(page.getByText("The training fight is cleared.")).toBeVisible();
  await page.goto("/profile");
  const orinAfter = (await page.getByRole("list", { name: "Character mastery" }).locator("li").filter({ hasText: "Orin" }).innerText()).replace(/\s+/g, " ");
  expect(orinAfter).toBe(orinBefore);
});

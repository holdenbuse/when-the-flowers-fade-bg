import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";

async function press(target: Locator) {
  await target.click({ force: true, timeout: 8000 });
}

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

async function battleFits(page: Page) {
  await expect.poll(async () => page.evaluate(() => {
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const buttons = [...document.querySelectorAll<HTMLElement>(".act-btn")];
    const cards = [...document.querySelectorAll<HTMLElement>(".hand-slot .gcard")];
    const off = buttons.some((el) => {
      const r = el.getBoundingClientRect();
      return r.width < 2 || r.top < -1 || r.left < -1 || r.bottom > vh + 1 || r.right > vw + 1;
    });
    const covered = buttons.some((button) => {
      const b = button.getBoundingClientRect();
      return cards.some((card) => {
        const c = card.getBoundingClientRect();
        const overlap = Math.max(0, Math.min(b.right, c.right) - Math.max(b.left, c.left))
          * Math.max(0, Math.min(b.bottom, c.bottom) - Math.max(b.top, c.top));
        return overlap > 8;
      });
    });
    const name = document.querySelector<HTMLElement>(".hud-name b");
    const nameCut = Boolean(name && name.scrollWidth > name.clientWidth + 2 && (name.textContent?.length ?? 0) <= 12);
    return { off, covered, nameCut };
  })).toEqual({ off: false, covered: false, nameCut: false });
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
  for (const viewport of [{ width: 1280, height: 900 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await battleFits(page);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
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

test("a click before hydration cannot select an open seat", async ({ page }) => {
  let hold = true;
  const waiting: Array<() => void> = [];
  await page.route("**/_next/static/**/*.js", async (route) => {
    if (hold) await new Promise<void>((resolve) => waiting.push(resolve));
    await route.continue();
  });
  await page.goto("/digital", { waitUntil: "domcontentloaded" });
  const seat = page.getByRole("radiogroup", { name: "Open seats for friends" }).getByRole("radio", { name: "1", exact: true });
  await expect(seat).toBeVisible();
  expect(await seat.evaluate((node) => node.closest("[inert]") !== null)).toBe(true);
  hold = false;
  for (const release of waiting) release();
  await seat.click();
  await expect(seat).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Overview" }).click();
  await expect(page.getByRole("button", { name: "Open the lobby" })).toBeVisible();
});

test("setup steps and the footer stay inside the screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/digital");
  for (const name of ["Party", "Difficulty", "Collections", "Length", "Overview"]) {
    const box = await page.getByRole("button", { name, exact: true }).boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(-1);
    expect(box!.x + box!.width).toBeLessThanOrEqual(391);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole("button", { name: "Overview" }).click();
  const endless = page.locator(".setup-foot").getByRole("button", { name: "Endless" });
  const foot = await endless.boundingBox();
  expect(foot).not.toBeNull();
  expect(foot!.width).toBeLessThan(280);
  const next = page.locator(".setup-foot").getByRole("button", { name: "Back" });
  await next.focus();
  await expect(next).toBeFocused();
});

test("a second browser joins an open seat without seeing the host hand", async ({ browser }) => {
  const host = await browser.newPage();
  await host.goto("/digital");
  const seat = host.getByRole("radiogroup", { name: "Open seats for friends" }).getByRole("radio", { name: "1", exact: true });
  await seat.click();
  await expect(seat).toHaveAttribute("aria-checked", "true");
  await host.getByRole("button", { name: "Overview" }).click();
  await expect(host.getByRole("button", { name: "Open the lobby" })).toBeVisible();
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
  // Hold the first reply until the player has switched seats. A slow command
  // must not swallow the seat change or submit consent under the first hero.
  let release!: () => void;
  const reply = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/commands", async route => {
    const response = await route.fetch();
    await reply;
    await route.fulfill({ response });
  }, { times: 1 });
  await page.getByRole("button", { name: "Signature" }).click();
  const rowan = page.getByRole("button", { name: "Act as Rowan" });
  try {
    await rowan.click();
    await expect(rowan).toHaveAttribute("aria-pressed", "true");
  } finally {
    release();
  }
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

async function dismissOverlays(page: Page): Promise<boolean> {
  const skip = page.getByRole("button", { name: "Skip" });
  if (await skip.isVisible()) {
    await skip.click();
    return true;
  }
  const boss = page.locator("button.boss-intro");
  if (await boss.isVisible()) {
    await boss.click();
    return true;
  }
  const phase = page.locator("button.phase-shift");
  if (await phase.isVisible()) {
    await phase.click();
    return true;
  }
  const cinematic = page.locator("button.cinematic");
  if (await cinematic.isVisible()) {
    await cinematic.click();
    return true;
  }
  const acquired = page.locator(".acquired");
  if (await acquired.isVisible()) {
    await acquired.click();
    return true;
  }
  const pass = page.getByRole("button", { name: "Pass", exact: true });
  if (await pass.isVisible()) {
    await pass.click();
    return true;
  }
  const choice = page.getByRole("dialog", { name: "A choice awaits" });
  if (await choice.isVisible()) {
    await choice.locator(".choice-options button").first().click();
    return true;
  }
  const chamber = page.getByRole("dialog", { name: /Before the blossom's chamber|Before the final chamber/ });
  if (await chamber.isVisible()) {
    const breathe = chamber.getByRole("button", { name: /Breathe with it/ });
    const confirm = chamber.getByRole("button", { name: "Confirm" });
    if ((await breathe.count()) > 0 && await breathe.isEnabled()) await breathe.click({ timeout: 3000 });
    if ((await confirm.count()) > 0 && await confirm.isEnabled()) {
      const sent = commandSent(page);
      await confirm.click({ timeout: 3000 });
      await acted(page, sent);
    } else {
      await page.keyboard.press("Escape");
      await expect(chamber).toBeHidden({ timeout: 3000 });
    }
    return true;
  }
  const ok = page.locator(".play-prompt").getByRole("button", { name: "OK" });
  if (await ok.isVisible()) {
    await ok.click();
    return true;
  }
  return false;
}

async function livingEnemies(page: Page) {
  return page.locator(".enemy-fig:not(.is-defeated)");
}

async function lowestEnemy(page: Page) {
  const enemies = await livingEnemies(page);
  const count = await enemies.count();
  let best = enemies.first();
  let hp = Number.POSITIVE_INFINITY;
  for (let index = 0; index < count; index += 1) {
    const button = enemies.nth(index);
    const label = (await button.getAttribute("aria-label")) ?? "";
    const match = label.match(/(\d+) of \d+ HP/);
    const value = match ? Number(match[1]) : Number.POSITIVE_INFINITY;
    if (value < hp) {
      hp = value;
      best = button;
    }
  }
  return best;
}

async function commandSent(page: Page) {
  return page.waitForResponse((response) => response.url().includes("/commands"), { timeout: 5000 });
}

async function acted(page: Page, sent: Promise<unknown>) {
  try {
    await sent;
  } catch (error) {
    if (await page.getByRole("button", { name: "Finish", exact: true }).isVisible()) return;
    if (await page.getByRole("dialog", { name: "Defeat" }).isVisible()) return;
    throw error;
  }
}

async function endTurn(page: Page) {
  if (await page.getByRole("dialog", { name: "Defeat" }).isVisible()) return;
  const anyway = page.getByRole("button", { name: "End anyway?" });
  const end = page.getByRole("button", { name: "End turn" });
  if (!(await anyway.isVisible()) && !(await end.isEnabled())) return;
  const sent = commandSent(page);
  if (await anyway.isVisible()) {
    await anyway.click();
    await acted(page, sent);
    return;
  }
  await end.click();
  const confirmed = await anyway.waitFor({ state: "visible", timeout: 800 }).then(() => true).catch(() => false);
  if (confirmed) await anyway.click();
  await acted(page, sent);
}

async function apLeft(page: Page) {
  const label = await page.locator(".res-ap").getAttribute("aria-label")
    ?? await page.locator(".res-ap [aria-label]").first().getAttribute("aria-label");
  return Number(label?.match(/\d+/)?.[0] ?? "0");
}

async function travelTo(page: Page, room: RegExp) {
  const hereName = room.source.replace(/^\^/, "").replace(/\\\.$/, "");
  for (let attempt = 0; attempt < 6; attempt += 1) {
    if (await dismissOverlays(page)) continue;
    const here = (await page.getByRole("main", { name: /battlefield/ }).getAttribute("aria-label")) ?? "";
    if (here.startsWith(hereName)) return;
    if (await apLeft(page) < 1) {
      await endTurn(page);
      continue;
    }
    const travel = page.getByRole("button", { name: "Travel" });
    if (!(await travel.isEnabled())) {
      await endTurn(page);
      continue;
    }
    await travel.click();
    const map = page.getByRole("dialog", { name: "Castle map" });
    const dest = map.getByRole("button", { name: room });
    if (!(await dest.isVisible()) || !(await dest.isEnabled())) {
      await page.keyboard.press("Escape");
      await endTurn(page);
      continue;
    }
    const sent = page.waitForResponse((response) => response.url().includes("/commands"), { timeout: 4000 });
    await dest.click();
    const moved = await sent.then(() => true).catch(() => false);
    if (moved) {
      await expect(map).toHaveCount(0);
      return;
    }
    await page.keyboard.press("Escape");
    await endTurn(page);
  }
  throw new Error(`Could not travel to ${room}`);
}

async function swing(page: Page) {
  if (await page.getByRole("button", { name: "Finish", exact: true }).isVisible()) return;
  if (await dismissOverlays(page)) return;
  const play = page.locator(".play-prompt").getByRole("button", { name: "Play" });
  if (await play.isVisible()) {
    const sent = commandSent(page);
    await play.click();
    await acted(page, sent);
    if (await play.isVisible()) await page.locator(".play-prompt").getByRole("button", { name: "Cancel" }).click();
    return;
  }
  const enemies = await livingEnemies(page);
  const count = await enemies.count();
  if (count === 0) return;
  const hp = Number(await page.locator(".hero-hud").getByRole("meter", { name: "HP" }).getAttribute("aria-valuenow"));
  const wardBadge = page.locator(".hero-hud .ward-badge b");
  const ward = (await wardBadge.count()) ? Number(await wardBadge.first().textContent()) : 0;
  const cards = page.getByRole("group", { name: "Your hand" }).getByRole("button");
  const labels = await cards.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label") ?? ""));
  const usable = (label: string) => !label.includes("Unavailable");
  if (hp <= 8) {
    const heal = labels.findIndex((label) => usable(label) && /Heal \d+/.test(label));
    if (heal >= 0) {
      await press(cards.nth(heal));
      const sent = commandSent(page);
      if (await play.isVisible()) await play.click();
      else await press(cards.nth(heal));
      await acted(page, sent);
      return;
    }
  }
  if (ward === 0 && hp <= 6) {
    const defend = page.getByRole("button", { name: "Defend" });
    if (await defend.isEnabled()) {
      await Promise.all([commandSent(page), defend.click()]);
      return;
    }
  }
  let best = -1;
  let score = 0;
  labels.forEach((label, index) => {
    if (!usable(label)) return;
    const match = label.match(/Deal (\d+) damage/);
    const value = match ? Number(match[1]) : 0;
    if (value > score) {
      best = index;
      score = value;
    }
  });
  if (best >= 0) {
    await press(cards.nth(best));
    const sent = commandSent(page);
    if (count > 1) await press(await lowestEnemy(page));
    else if (await play.isVisible()) await play.click();
    else await press(cards.nth(best));
    await acted(page, sent);
    return;
  }
  const strike = page.getByRole("button", { name: "Strike" });
  if (await strike.isEnabled()) {
    if (count > 1) {
      await strike.click();
      const sent = commandSent(page);
      await press(await lowestEnemy(page));
      await acted(page, sent);
    } else {
      const sent = commandSent(page);
      await strike.click();
      await acted(page, sent);
    }
    return;
  }
  await endTurn(page);
}

async function shopOnce(page: Page): Promise<boolean> {
  const library = page.getByRole("dialog", { name: "The Library" });
  if (!(await library.isVisible())) {
    const open = page.getByRole("button", { name: "Open Library" });
    if (!(await open.isVisible())) return false;
    await open.click();
    await expect(library).toBeVisible();
  }
  const slots = library.locator(".shelf-slot", { has: library.locator(".buy-btn:not(.is-blocked)", { hasText: "Review purchase" }) });
  const count = await slots.count();
  let review = slots.first().locator(".buy-btn");
  for (let index = 0; index < count; index += 1) {
    const text = await slots.nth(index).innerText();
    if (/Deal \d+/.test(text)) {
      review = slots.nth(index).locator(".buy-btn");
      break;
    }
  }
  if (!(await review.isVisible())) {
    await library.getByRole("button", { name: "Leave the Library" }).click();
    await expect(library).toHaveCount(0);
    return false;
  }
  await review.click();
  const confirm = page.getByRole("button", { name: /Confirm purchase/ });
  await expect(confirm).toBeEnabled();
  await Promise.all([commandSent(page), confirm.click()]);
  const acquired = page.locator(".acquired");
  if (await acquired.isVisible()) await acquired.click();
  return true;
}

async function takeChamberGift(page: Page) {
  const story = page.getByRole("button", { name: "Before the chamber" });
  if (!(await story.isVisible()) || !(await story.isEnabled())) return;
  await story.click({ timeout: 3000 });
  const chamber = page.getByRole("dialog", { name: /Before the blossom's chamber/ });
  if (!(await chamber.isVisible())) return;
  const breathe = chamber.getByRole("button", { name: /Breathe with it/ });
  if (await breathe.isEnabled()) await breathe.click({ timeout: 3000 });
  const confirm = chamber.getByRole("button", { name: "Confirm" });
  if (!(await confirm.isEnabled())) {
    await page.keyboard.press("Escape");
    await expect(chamber).toBeHidden({ timeout: 3000 });
    return;
  }
  const sent = commandSent(page);
  await confirm.click({ timeout: 3000 });
  await acted(page, sent);
}

async function clearFloorOne(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/digital");
  await page.getByRole("button", { name: "Endless" }).first().click();
  await page.getByLabel("Seed").fill("climb-orin-9");
  await page.getByRole("button", { name: "Start the climb" }).click();
  await page.waitForURL(/\/digital\/[0-9a-f-]+/);
  await skipIntro(page);
  let stage: "fight" | "library" | "boss" = "fight";
  await travelTo(page, /^Floor Fight\./);
  page.setDefaultTimeout(12_000);
  for (let guard = 0; guard < 240; guard += 1) {
    if (await page.getByRole("button", { name: "Finish", exact: true }).isVisible()) return;
    if (await page.getByRole("dialog", { name: "Defeat" }).isVisible()) {
      throw new Error(await page.locator(".results-reason").innerText());
    }
    if (await dismissOverlays(page)) continue;
    const room = (await page.getByRole("main", { name: /battlefield/ }).getAttribute("aria-label")) ?? "";
    if (stage === "fight") {
      if ((await (await livingEnemies(page)).count()) === 0 && room.startsWith("Floor Fight")) {
        await travelTo(page, /^Floor 1\./);
        await takeChamberGift(page);
        await travelTo(page, /^Floor Library\./);
        stage = "library";
      } else await swing(page);
      continue;
    }
    if (stage === "library") {
      const bought = await shopOnce(page);
      if (!bought) {
        await travelTo(page, /^Floor Boss\./);
        stage = "boss";
      }
      continue;
    }
    if ((await (await livingEnemies(page)).count()) === 0 && room.startsWith("Floor Boss")) return;
    await swing(page);
  }
  throw new Error("Floor 1 did not reach its checkpoint.");
}

async function carriedBuild(page: Page) {
  const hud = page.locator(".hero-hud");
  const hp = await hud.getByRole("meter", { name: "HP" }).getAttribute("aria-valuenow");
  const essence = (await hud.locator(".res-essence b").innerText()).trim();
  const deck = (await hud.locator(".hud-deck span").nth(0).innerText()).trim();
  const hand = (await hud.locator(".hud-deck span").nth(1).innerText()).trim();
  const cards = await page.getByRole("group", { name: "Your hand" }).getByRole("button").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label") ?? "").sort());
  return { hp, essence, deck, hand, cards };
}

test("a cleared Endless floor can finish into the Book or climb with the same build", async ({ page }) => {
  test.setTimeout(720_000);
  await page.goto("/profile");
  const record = page.locator(".book-stat-block", { has: page.getByRole("heading", { name: "Castle record" }) });
  await expect(record).toContainText("Endless best");
  await expect(record).toContainText("None");

  await clearFloorOne(page);
  await expect(page.getByRole("button", { name: "Finish", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue" })).toBeVisible();
  await expect(page.getByText(/Floor 1 is clear/)).toBeVisible();
  const before = await carriedBuild(page);
  for (const viewport of [{ width: 1280, height: 900 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await noOverflow(page);
    await expect(page.getByRole("button", { name: "Finish", exact: true })).toBeVisible();
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("main", { name: "Floor 2 battlefield" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Finish", exact: true })).toHaveCount(0);
  const after = await carriedBuild(page);
  expect(after).toEqual(before);
  await page.goto("/profile");
  await expect(record).toContainText("None");

  await clearFloorOne(page);
  await page.getByRole("button", { name: "Finish", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Victory" })).toBeVisible();
  await expect(page.getByText("The party finished on floor 1.")).toBeVisible();
  await expect(page.getByText("Endless floor 1. A higher floor is kept in the Book of Memories.")).toBeVisible();
  await expect(page.getByText(/Account XP/)).toHaveCount(0);
  await page.getByRole("link", { name: "Book of Memories" }).click();
  await expect(page).toHaveURL(/\/profile/);
  await expect(record).toContainText("Floor 1");
  await expect(record.getByText("Floor 1", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Adventure History/ }).click();
  await expect(page.getByText("No adventures are recorded yet.")).toBeVisible();
});

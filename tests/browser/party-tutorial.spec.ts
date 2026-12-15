import { expect, test, type Page } from "@playwright/test";

const HEROES = ["Orin", "Rowan", "Mira", "Tilly", "White Prince", "Arthur", "Old Stranger"];

async function press(page: Page, name: string | RegExp) {
  const target = page.getByRole("button", { name }).first();
  await target.click({ force: true, timeout: 8000 });
}

function commandOk(page: Page) {
  return page.waitForResponse((response) => response.url().includes("/commands") && response.ok(), { timeout: 12_000 });
}

async function endTurn(page: Page) {
  const anyway = page.getByRole("button", { name: "End anyway?" });
  const end = page.getByRole("button", { name: "End turn" });
  const sent = commandOk(page);
  if (await anyway.isVisible()) {
    await anyway.click({ force: true });
    await sent;
    return;
  }
  await end.click({ force: true });
  const confirmed = await anyway.waitFor({ state: "visible", timeout: 1000 }).then(() => true).catch(() => false);
  if (confirmed) await anyway.click({ force: true });
  await sent;
}

async function partyBox(page: Page) {
  return page.evaluate(() => {
    const roster = document.querySelector(".setup-party .hero-roster")!.getBoundingClientRect();
    const spot = document.querySelector(".setup-party .hero-spotlight")!.getBoundingClientRect();
    const seats = document.querySelector(".setup-seats")!.getBoundingClientRect();
    const handling = document.querySelector(".setup-party .spot-handling")!.getBoundingClientRect();
    const text = document.querySelector(".setup-party .spot-text")!.getBoundingClientRect();
    const sprite = document.querySelector(".setup-party .spot-sprite")!.getBoundingClientRect();
    return {
      below: spot.top >= roster.bottom - 2 && spot.left <= roster.left + 12,
      seatsBelow: seats.top >= spot.bottom - 2,
      beside: text.left >= sprite.right - 4 && text.width > sprite.width,
      clipped: handling.bottom > spot.bottom + 2 || handling.right > window.innerWidth + 1 || handling.left < -1,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    };
  });
}

test("the party spotlight sits below the roster for every hero", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await page.getByRole("link", { name: "Begin Adventure" }).click();
  await expect(page.getByRole("heading", { name: "Begin Adventure" })).toBeVisible();
  const orin = page.getByRole("button", { name: /Orin/ });
  const tilly = page.getByRole("button", { name: /Tilly/ });
  await expect(orin).toHaveAttribute("aria-pressed", "true");

  for (const width of [1280, 768, 390]) {
    await page.setViewportSize({ width, height: width === 768 ? 1024 : width === 390 ? 844 : 900 });
    for (const name of HEROES) {
      const hero = page.getByRole("button", { name: new RegExp(name) });
      await hero.hover();
      await expect(page.locator(".setup-party .hero-spotlight h2")).toHaveText(name);
      await expect(partyBox(page)).resolves.toEqual({ below: true, seatsBelow: true, beside: true, clipped: false, overflow: false });
    }
    await page.mouse.move(2, 2);
    await page.locator(".setup-party .hero-roster").getByRole("button", { name: /Orin/ }).focus();
    await expect(page.locator(".setup-party .hero-spotlight h2")).toHaveText("Orin");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(page.locator(".setup-party .hero-spotlight h2")).toHaveText("Tilly");
    await expect(page.locator(".setup-party .hero-spotlight")).toContainText("Pip the Familiar");
  }

  await page.setViewportSize({ width: 1280, height: 900 });
  await tilly.click();
  await expect(tilly).toHaveAttribute("aria-pressed", "true");
  await expect(orin).toHaveAttribute("aria-pressed", "true");
  await tilly.click();
  await expect(tilly).toHaveAttribute("aria-pressed", "false");
  await expect(orin).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("radio", { name: "1" }).click();
  await expect(page.getByRole("radio", { name: "1" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("radio", { name: "0" }).click();
  await expect(page.getByRole("radio", { name: "0" })).toHaveAttribute("aria-checked", "true");
  await tilly.hover();
  await page.screenshot({ path: "/opt/cursor/artifacts/party-spotlight-desktop.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await tilly.scrollIntoViewIfNeeded();
  await page.locator(".setup-party .hero-spotlight").scrollIntoViewIfNeeded();
  await page.screenshot({ path: "/opt/cursor/artifacts/party-spotlight-phone.png", fullPage: true });
});

test("the multiplayer lobby keeps its own spotlight column", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/digital");
  await page.getByRole("radio", { name: "1" }).click();
  await page.getByRole("button", { name: "Overview" }).click();
  await page.getByRole("button", { name: "Open the lobby" }).click();
  await page.waitForURL(/\/digital\/lobby\//);
  await expect(page.getByRole("heading", { name: "Orin" })).toBeVisible();
  const placed = await page.evaluate(() => {
    const roster = document.querySelector(".lobby-board .hero-roster")!.getBoundingClientRect();
    const spot = document.querySelector(".lobby-board .hero-spotlight")!.getBoundingClientRect();
    return spot.left >= roster.right - 8 && spot.top < roster.bottom;
  });
  expect(placed).toBe(true);
  await page.screenshot({ path: "/opt/cursor/artifacts/lobby-spotlight-desktop.png" });
});

async function playLesson(page: Page, label: "desktop" | "phone") {
  const coach = page.getByRole("region", { name: "Tutorial" });
  await expect(coach.getByRole("heading", { name: "Open Travel" })).toBeVisible();
  await expect(coach).toContainText("costs 1 AP");
  const actionVisible = await page.evaluate(() => {
    const region = document.querySelector(".tutorial-coach");
    if (!region) return false;
    const action = [...region.querySelectorAll("p")].find((entry) => entry.textContent?.includes("Press Travel"));
    if (!action) return false;
    const box = region.getBoundingClientRect();
    const line = action.getBoundingClientRect();
    return line.top >= box.top - 1 && line.bottom <= box.bottom + 2;
  });
  expect(actionVisible).toBe(true);
  await expect(page.getByRole("button", { name: "Skip" })).toHaveCount(0);
  const coachBox = await coach.boundingBox();
  const travel = await page.getByRole("button", { name: "Travel" }).boundingBox();
  expect(coachBox && travel && travel.y >= coachBox.y + coachBox.height - 2).toBe(true);
  await page.screenshot({ path: `/opt/cursor/artifacts/tutorial-first-${label}.png` });

  await press(page, "Travel");
  await page.getByRole("button", { name: /Minor encounter/ }).click();
  await expect(coach.getByRole("heading", { name: "Play a card" })).toBeVisible();
  await expect(coach).toContainText("You changed rooms");

  await press(page, /Wild Growth/);
  await page.locator(".play-prompt").getByRole("button", { name: "Play", exact: true }).click();
  await expect(coach.getByRole("heading", { name: "Strike or Defend" })).toBeVisible();
  await expect(coach).toContainText("The card resolved");

  await press(page, "Defend");
  await expect(coach.getByRole("heading", { name: "End the turn" })).toBeVisible();
  await expect(coach).toContainText("You gained Ward");

  await endTurn(page);
  await expect(coach.getByRole("heading", { name: "Clear the room" })).toBeVisible();
  await expect(coach).toContainText(/The enemy acted/);

  for (let step = 0; step < 16; step += 1) {
    const restore = page.getByRole("button", { name: "Restore room" });
    if (await restore.isEnabled()) break;
    const strike = page.getByRole("button", { name: "Strike" });
    if (await strike.isEnabled()) {
      const before = await page.locator(".hero-hud").getByRole("img", { name: /AP/ }).getAttribute("aria-label");
      const sent = commandOk(page);
      await strike.click({ force: true });
      await sent;
      await expect.poll(async () => {
        if (await restore.isEnabled()) return true;
        const ap = await page.locator(".hero-hud").getByRole("img", { name: /AP/ }).getAttribute("aria-label");
        return ap !== before;
      }).toBe(true);
      continue;
    }
    await endTurn(page);
  }
  await expect(page.getByRole("button", { name: "Restore room" })).toBeEnabled();
  const restored = commandOk(page);
  await press(page, "Restore room");
  await restored;
  await expect(page.getByRole("dialog", { name: "Lesson complete" })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Lesson complete" })).toContainText("Book of Memories does not record it");
  await page.screenshot({ path: `/opt/cursor/artifacts/tutorial-complete-${label}.png` });
  await page.getByRole("link", { name: "Return to the menu" }).click();
  await page.waitForURL(/\/$/);
}

test("the tutorial teaches the fight and stays out of the Book", async ({ page }) => {
  test.setTimeout(180_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await page.getByRole("link", { name: "Begin Adventure" }).click();
  await page.getByRole("button", { name: "Overview" }).click();
  await page.getByRole("button", { name: "Tutorial" }).click();
  await page.waitForURL(/\/digital\/[0-9a-f-]+/);
  await playLesson(page, "desktop");
});

test("the tutorial is playable on a phone", async ({ page }) => {
  test.setTimeout(180_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("link", { name: "Begin Adventure" }).click();
  await page.getByRole("button", { name: "Overview" }).click();
  await page.getByRole("button", { name: "Tutorial" }).click();
  await page.waitForURL(/\/digital\/[0-9a-f-]+/);
  const coach = page.getByRole("region", { name: "Tutorial" });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow).toBe(false);
  await expect(coach.getByRole("heading", { name: "Open Travel" })).toBeVisible();
  await playLesson(page, "phone");
});

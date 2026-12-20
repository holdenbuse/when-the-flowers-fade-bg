import { expect, test, type Page } from "@playwright/test";

function send(page: Page, path: string, payload?: unknown) {
  return page.evaluate(async ({ path, payload }) => {
    const response = await fetch("/api/digital/sessions" + path, payload ? {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    } : {});
    if (!response.ok) throw new Error(await response.text());
    return response.json();
  }, { path, payload });
}

test("six browser seats agree after rapid actions, repeated delivery, and reload", async ({ browser, baseURL }) => {
  test.setTimeout(150_000);
  const errors: string[] = [];
  const contexts = await Promise.all(Array.from({ length: 6 }, () => browser.newContext({ baseURL, reducedMotion: "reduce" })));
  try {
    const pages = await Promise.all(contexts.map(async context => {
      const page = await context.newPage();
      page.on("pageerror", error => errors.push(error.message));
      page.on("console", message => { if (message.type() === "error") errors.push(message.location().url + " " + message.text()); });
      await page.goto("/digital");
      await expect(page.getByRole("heading", { name: "Begin Adventure" })).toBeVisible();
      return page;
    }));
    const host = pages[0]!;
    const { id } = await send(host, "", {
      settings: { difficulty: 3, complexity: 3, durationRooms: 10 }, heroes: ["orin"], seed: "audit", open: 5,
    });
    const path = "/" + id;
    await Promise.all(pages.slice(1).map(page => send(page, path + "/join", {})));
    const views = await Promise.all(pages.map(page => send(page, path)));
    const seats = views.map(response => response.view.you[0]);
    expect(new Set(seats)).toEqual(new Set(["p1","p2","p3","p4","p5","p6"]));
    await Promise.all(pages.map(page => page.goto("/digital/" + id)));
    await expect(host.getByRole("button", { name: "Skip" })).toBeVisible();
    await host.keyboard.press("Escape");
    const body = { command: { id: "move-once", type: "move", roomId: "room-4" }, seatId: seats[0], expected: { generation: 0, count: views[0].view.commandCount } };
    const replies = await Promise.all(Array.from({ length: 12 }, () => send(host, path + "/commands", body)));
    expect(new Set(replies.map(r => r.view.commandCount))).toEqual(new Set([body.expected.count + 1]));
    const defend = host.getByRole("button", { name: /^Defend/ });
    await expect(defend).toBeEnabled();
    await defend.evaluate(button => { for (let i = 0; i < 20; i++) (button as HTMLButtonElement).click(); });
    await expect.poll(async () => (await send(host, path)).view.commandCount).toBe(body.expected.count + 2);
    await pages[4]!.reload();
    const results = await Promise.all(pages.map(page => send(page, path)));
    for (const [i, response] of results.entries()) {
      expect(response.view.you).toEqual([seats[i]]);
      expect(response.view.commandCount).toBe(body.expected.count + 2);
      expect(response.view.players[0].ward).toBe(1);
    }
    expect(errors).toEqual([]);
  } finally {
    await Promise.all(contexts.map(context => context.close()));
  }
});

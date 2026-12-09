import { NextResponse } from "next/server";
import { validateSettings } from "@/lib/domain/presets";
import { fromStore, requireUser, store } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;
  const sessions = store();
  await sessions.refreshIndex();
  return NextResponse.json({ sessions: sessions.list(user) });
}

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  const body = (await request.json().catch(() => null)) as { settings?: unknown; hostPlays?: unknown; hostCharacters?: unknown } | null;
  const settings = validateSettings(body?.settings);
  if (!settings) {
    return NextResponse.json({ error: { code: "settings", message: "Choose a valid difficulty, complexity, duration, and player count." } }, { status: 400 });
  }
  if (!store().allow(`create:${user}`, 10, 10 * 60 * 1000)) {
    return NextResponse.json({ error: { code: "rate", message: "Too many adventures were created just now." } }, { status: 429 });
  }
  const hostPlays = body?.hostPlays === true;
  const requested = body?.hostCharacters;
  const hostCharacters = typeof requested === "number" && Number.isFinite(requested) ? Math.floor(requested) : 1;
  const result = await store().create(user, settings, hostPlays, hostCharacters);
  return fromStore(result, 201);
}

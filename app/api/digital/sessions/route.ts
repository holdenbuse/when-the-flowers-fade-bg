import { NextResponse } from "next/server";
import { HERO_ORDER } from "@/digital/content/cards";
import { createDigital, listDigital } from "@/digital/server/sessions";
import { ensureDigitalController } from "@/digital/server/http";
import type { DigitalSettings, HeroId } from "@/digital/engine/types";

export const dynamic = "force-dynamic";

const DURATIONS = [4, 6, 10, 15, 20];

function settingsOf(value: unknown): DigitalSettings | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as { difficulty?: unknown; complexity?: unknown; durationRooms?: unknown };
  const difficulty = Number(raw.difficulty);
  const complexity = Number(raw.complexity);
  const durationRooms = Number(raw.durationRooms);
  if (![1, 2, 3, 4, 5].includes(difficulty) || ![1, 2, 3, 4, 5].includes(complexity) || !DURATIONS.includes(durationRooms)) return null;
  return { difficulty: difficulty as DigitalSettings["difficulty"], complexity: complexity as DigitalSettings["complexity"], durationRooms: durationRooms as DigitalSettings["durationRooms"] };
}

export async function GET() {
  const controllerId = await ensureDigitalController();
  return NextResponse.json({ sessions: listDigital(controllerId) });
}

export async function POST(request: Request) {
  const controllerId = await ensureDigitalController();
  const body = (await request.json().catch(() => null)) as { settings?: unknown; heroes?: unknown; open?: unknown; tutorial?: unknown; practice?: unknown } | null;
  const settings = settingsOf(body?.settings);
  if (!settings) return NextResponse.json({ error: { message: "Choose a difficulty, complexity, and duration." } }, { status: 400 });
  const heroes = Array.isArray(body?.heroes) ? body.heroes.filter((hero): hero is HeroId => typeof hero === "string" && HERO_ORDER.includes(hero as HeroId)) : [];
  if (heroes.length < 1) return NextResponse.json({ error: { message: "Choose at least one hero." } }, { status: 400 });
  const created = createDigital({
    controllerId,
    settings,
    heroes,
    open: typeof body?.open === "number" ? body.open : 0,
    tutorial: body?.tutorial === true,
    practice: body?.practice === true,
  });
  return NextResponse.json({ id: created.id, view: created.view }, { status: 201 });
}

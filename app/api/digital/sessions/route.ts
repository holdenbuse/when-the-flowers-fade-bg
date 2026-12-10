import { NextResponse } from "next/server";
import { HERO_ORDER } from "@/digital/content/cards";
import { createDigital, listDigital } from "@/digital/server/sessions";
import { digitalController, ensureDigitalController } from "@/digital/server/http";
import type { DigitalSettings, HeroId } from "@/digital/engine/types";

export const dynamic = "force-dynamic";

function answered(error: unknown, status = 500) {
  const message = error instanceof Error && error.message ? error.message : "The adventure did not start.";
  return NextResponse.json({ error: { message } }, { status });
}

export async function GET() {
  try {
    const controllerId = await digitalController();
    if (!controllerId) return NextResponse.json({ sessions: [] });
    return NextResponse.json({ sessions: await listDigital(controllerId) });
  } catch (error) {
    return answered(error);
  }
}

export async function POST(request: Request) {
  try {
    const controllerId = await ensureDigitalController();
    const body = (await request.json().catch(() => null)) as { settings?: DigitalSettings; heroes?: HeroId[]; open?: number; seed?: string; tutorial?: boolean; practice?: boolean } | null;
    const settings = body?.settings;
    const heroes = (body?.heroes ?? []).filter((hero): hero is HeroId => HERO_ORDER.includes(hero));
    if (!settings || heroes.length === 0) return NextResponse.json({ error: { message: "Choose at least one hero." } }, { status: 400 });
    const created = await createDigital({ controllerId, settings, heroes, open: body?.open ?? 0, seed: body?.seed, tutorial: body?.tutorial, practice: body?.practice });
    return NextResponse.json({ id: created.id, view: created.view });
  } catch (error) {
    return answered(error);
  }
}

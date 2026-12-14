import { NextResponse } from "next/server";
import { HERO_ORDER } from "@/digital/content/cards";
import { diagnoseAdventure } from "@/digital/content/adventures";
import { diagnoseEndless } from "@/digital/content/endless";
import { diagnoseChamber } from "@/digital/content/training-chamber";
import { createDigital, listDigital } from "@/digital/server/sessions";
import { ensureDigitalController } from "@/digital/server/http";
import { playingControllers } from "@/lib/memories/http";
import type { DigitalSettings, HeroId } from "@/digital/engine/types";

export const dynamic = "force-dynamic";

function answered(error: unknown, status = 500) {
  const message = error instanceof Error && error.message ? error.message : "The adventure did not start.";
  return NextResponse.json({ error: { message } }, { status });
}

export async function GET(request: Request) {
  try {
    const controllers = await playingControllers(request);
    const sessions = [];
    const seen = new Set<string>();
    for (const controllerId of controllers) {
      for (const session of await listDigital(controllerId)) {
        if (seen.has(session.id)) continue;
        seen.add(session.id);
        sessions.push(session);
      }
    }
    return NextResponse.json({ sessions });
  } catch (error) {
    return answered(error);
  }
}

export async function POST(request: Request) {
  try {
    const browserId = await ensureDigitalController();
    const controllers = await playingControllers(request);
    const controllerId = controllers.find((id) => id !== browserId) ?? browserId;
    const body = (await request.json().catch(() => null)) as { settings?: DigitalSettings; heroes?: HeroId[]; open?: number; seed?: string; tutorial?: boolean; practice?: boolean; training?: HeroId; chamber?: unknown; adventure?: unknown; endless?: unknown } | null;
    if (body?.endless) {
      const diagnosed = diagnoseEndless(body.endless);
      if (!diagnosed.setup) return NextResponse.json({ error: { message: "The endless run needs a few fixes.", issues: diagnosed.issues } }, { status: 400 });
      const created = await createDigital({ controllerId, hostProfileId: controllerId, browserId, settings: diagnosed.setup.settings, endless: diagnosed.setup });
      return NextResponse.json({ id: created.id, view: created.view });
    }
    if (body?.adventure) {
      const diagnosed = diagnoseAdventure(body.adventure);
      if (!diagnosed.adventure) return NextResponse.json({ error: { message: "The adventure needs a few fixes.", issues: diagnosed.issues } }, { status: 400 });
      const created = await createDigital({ controllerId, hostProfileId: controllerId, browserId, settings: diagnosed.adventure.settings, adventure: diagnosed.adventure });
      return NextResponse.json({ id: created.id, view: created.view });
    }
    if (body?.chamber) {
      const diagnosed = diagnoseChamber(body.chamber);
      if (!diagnosed.chamber) return NextResponse.json({ error: { message: "The chamber needs a few fixes.", issues: diagnosed.issues } }, { status: 400 });
      const created = await createDigital({ controllerId, hostProfileId: controllerId, browserId, settings: { difficulty: 1, complexity: 1, durationRooms: 4 }, heroes: diagnosed.chamber.heroes, practice: true, chamber: diagnosed.chamber });
      return NextResponse.json({ id: created.id, view: created.view });
    }
    const settings = body?.settings;
    const heroes = (body?.heroes ?? []).filter((hero): hero is HeroId => HERO_ORDER.includes(hero));
    const training = body?.training && HERO_ORDER.includes(body.training) ? body.training : undefined;
    if (body?.training && !training) return NextResponse.json({ error: { message: "That training lesson is not available." } }, { status: 400 });
    if (!settings || heroes.length === 0) return NextResponse.json({ error: { message: "Choose at least one hero." } }, { status: 400 });
    const created = await createDigital({ controllerId, hostProfileId: controllerId, browserId, settings, heroes, open: body?.open ?? 0, seed: body?.seed, tutorial: body?.tutorial, practice: body?.practice, training });
    return NextResponse.json({ id: created.id, view: created.view });
  } catch (error) {
    return answered(error);
  }
}

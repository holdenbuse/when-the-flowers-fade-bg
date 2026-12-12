import { NextResponse } from "next/server";
import { joinDigital } from "@/digital/server/sessions";
import { ensureDigitalController } from "@/digital/server/http";
import { playingControllers } from "@/lib/memories/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const controllers = await playingControllers(request);
    const controllerId = controllers[0] ?? await ensureDigitalController();
    const { id } = await context.params;
    const result = await joinDigital(id, controllerId);
    if (!result.ok) return NextResponse.json({ error: { message: result.message }, view: result.view }, { status: 409 });
    return NextResponse.json({ view: result.view });
  } catch (error) {
    const message = error instanceof Error && error.message ? error.message : "The castle did not answer.";
    return NextResponse.json({ error: { message } }, { status: 500 });
  }
}

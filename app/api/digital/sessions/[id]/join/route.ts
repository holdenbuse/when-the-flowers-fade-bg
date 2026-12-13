import { NextResponse } from "next/server";
import { joinDigital } from "@/digital/server/sessions";
import { ensureDigitalController } from "@/digital/server/http";
import { playingControllers } from "@/lib/memories/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const browserId = await ensureDigitalController();
    const controllers = await playingControllers(request);
    const controllerId = controllers.find((id) => id !== browserId) ?? browserId;
    const { id } = await context.params;
    const result = await joinDigital(id, controllerId, browserId);
    if (!result.ok) return NextResponse.json({ error: { message: result.message }, view: result.view }, { status: 409 });
    return NextResponse.json({ view: result.view });
  } catch (error) {
    const message = error instanceof Error && error.message ? error.message : "The castle did not answer.";
    return NextResponse.json({ error: { message } }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { attachBrowser, deleteDigital, readDigital, reassignDigital, resetDigital } from "@/digital/server/sessions";
import { ensureDigitalController } from "@/digital/server/http";
import { playingControllers } from "@/lib/memories/http";

export const dynamic = "force-dynamic";

function answered(error: unknown) {
  const message = error instanceof Error && error.message ? error.message : "The castle did not answer.";
  return NextResponse.json({ error: { message } }, { status: 500 });
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const browserId = await ensureDigitalController();
    const controllers = await playingControllers(request);
    if (controllers.length === 0) return NextResponse.json({ error: { message: "This browser has no digital seat." } }, { status: 401 });
    const { id } = await context.params;
    for (const controllerId of controllers) {
      const view = await readDigital(id, controllerId);
      if (view && (view.you.length > 0 || view.openSeats.length > 0)) {
        if (view.you.length > 0) await attachBrowser(id, controllerId, browserId);
        return NextResponse.json({ view });
      }
    }
    return NextResponse.json({ error: { message: "This digital adventure is not on this server." } }, { status: 404 });
  } catch (error) {
    return answered(error);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const controllers = await playingControllers(request);
    if (controllers.length === 0) return NextResponse.json({ error: { message: "This browser has no digital seat." } }, { status: 401 });
    const { id } = await context.params;
    for (const controllerId of controllers) {
      if (await deleteDigital(id, controllerId)) return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: { message: "This digital adventure is not on this server." } }, { status: 404 });
  } catch (error) {
    return answered(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const controllers = await playingControllers(request);
    if (controllers.length === 0) return NextResponse.json({ error: { message: "This browser has no digital seat." } }, { status: 401 });
    const { id } = await context.params;
    const body = (await request.json().catch(() => null)) as { action?: unknown; seatId?: string; profileId?: string } | null;
    if (body?.action === "reassign" && body.seatId && body.profileId) {
      for (const controllerId of controllers) {
        const result = await reassignDigital(id, controllerId, body.seatId, body.profileId);
        if (result.ok) return NextResponse.json({ ok: true });
        if (result.message && result.message !== "You cannot move that character.") return NextResponse.json({ error: { message: result.message } }, { status: 403 });
      }
      return NextResponse.json({ error: { message: "You cannot move that character." } }, { status: 403 });
    }
    if (body?.action !== "reset") return NextResponse.json({ error: { message: "That action is not available." } }, { status: 400 });
    for (const controllerId of controllers) {
      const view = await resetDigital(id, controllerId);
      if (view) return NextResponse.json({ view });
    }
    return NextResponse.json({ error: { message: "This digital adventure is not on this server." } }, { status: 404 });
  } catch (error) {
    return answered(error);
  }
}

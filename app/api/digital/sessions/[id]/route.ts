import { NextResponse } from "next/server";
import { deleteDigital, readDigital, resetDigital } from "@/digital/server/sessions";
import { digitalController } from "@/digital/server/http";

export const dynamic = "force-dynamic";

function answered(error: unknown) {
  const message = error instanceof Error && error.message ? error.message : "The castle did not answer.";
  return NextResponse.json({ error: { message } }, { status: 500 });
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const controllerId = await digitalController();
    if (!controllerId) return NextResponse.json({ error: { message: "This browser has no digital seat." } }, { status: 401 });
    const { id } = await context.params;
    const view = await readDigital(id, controllerId);
    if (!view || (view.you.length === 0 && view.openSeats.length === 0)) return NextResponse.json({ error: { message: "This digital adventure is not on this server." } }, { status: 404 });
    return NextResponse.json({ view });
  } catch (error) {
    return answered(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const controllerId = await digitalController();
    if (!controllerId) return NextResponse.json({ error: { message: "This browser has no digital seat." } }, { status: 401 });
    const { id } = await context.params;
    const removed = await deleteDigital(id, controllerId);
    if (!removed) return NextResponse.json({ error: { message: "This digital adventure is not on this server." } }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return answered(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const controllerId = await digitalController();
    if (!controllerId) return NextResponse.json({ error: { message: "This browser has no digital seat." } }, { status: 401 });
    const { id } = await context.params;
    const body = (await request.json().catch(() => null)) as { action?: unknown } | null;
    if (body?.action !== "reset") return NextResponse.json({ error: { message: "That action is not available." } }, { status: 400 });
    const view = await resetDigital(id, controllerId);
    if (!view) return NextResponse.json({ error: { message: "This digital adventure is not on this server." } }, { status: 404 });
    return NextResponse.json({ view });
  } catch (error) {
    return answered(error);
  }
}

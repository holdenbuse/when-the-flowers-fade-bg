import { NextResponse } from "next/server";
import { parseCommand } from "@/digital/server/command";
import { commandDigital } from "@/digital/server/sessions";
import { playingControllers } from "@/lib/memories/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const controllers = await playingControllers(request);
    if (controllers.length === 0) return NextResponse.json({ error: { message: "This browser has no digital seat." } }, { status: 401 });
    const body = await request.json().catch(() => null);
    const parsed = parseCommand(body);
    const expected = body?.expected;
    if (expected !== undefined && (!Number.isSafeInteger(expected?.count) || !Number.isSafeInteger(expected?.generation))) {
      return NextResponse.json({ error: { message: "Invalid board revision." } }, { status: 400 });
    }
    if ("error" in parsed) return NextResponse.json({ error: { message: parsed.error } }, { status: 400 });
    const { id } = await context.params;
    let result = await commandDigital(id, controllers[0]!, parsed.command, parsed.seatId, expected);
    for (const controllerId of controllers.slice(1)) {
      if (result.ok || result.error !== "seat") break;
      result = await commandDigital(id, controllerId, parsed.command, parsed.seatId, expected);
    }
    if (!result.ok && result.error === "missing") return NextResponse.json({ error: { message: result.message } }, { status: 404 });
    if (!result.ok) return NextResponse.json({ error: { code: result.error, message: result.message }, view: result.view, hash: result.hash }, { status: 409 });
    return NextResponse.json({ view: result.view, hash: result.hash });
  } catch (error) {
    const message = error instanceof Error && error.message ? error.message : "The castle did not answer.";
    return NextResponse.json({ error: { message } }, { status: 500 });
  }
}

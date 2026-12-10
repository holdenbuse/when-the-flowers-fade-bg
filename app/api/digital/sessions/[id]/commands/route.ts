import { NextResponse } from "next/server";
import { parseCommand } from "@/digital/server/command";
import { commandDigital } from "@/digital/server/sessions";
import { digitalController } from "@/digital/server/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const controllerId = await digitalController();
  if (!controllerId) return NextResponse.json({ error: { message: "This browser has no digital seat." } }, { status: 401 });
  const parsed = parseCommand(await request.json().catch(() => null));
  if ("error" in parsed) return NextResponse.json({ error: { message: parsed.error } }, { status: 400 });
  const { id } = await context.params;
  const result = commandDigital(id, controllerId, parsed.command, parsed.seatId);
  if (!result.ok && result.error === "missing") return NextResponse.json({ error: { message: result.message } }, { status: 404 });
  if (!result.ok) return NextResponse.json({ error: { code: result.error, message: result.message }, view: result.view, hash: result.hash }, { status: 409 });
  return NextResponse.json({ view: result.view, hash: result.hash });
}

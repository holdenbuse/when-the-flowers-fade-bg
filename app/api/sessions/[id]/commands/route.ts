import { NextResponse } from "next/server";
import { fromStore, requireUser, store } from "@/lib/server/http";
import { parseCommand } from "@/lib/server/parse-command";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  if (!store().allow(`cmd:${user}`, 180, 60 * 1000)) {
    return NextResponse.json({ error: { code: "rate", message: "Too many edits. Pause for a moment." } }, { status: 429 });
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.commandId !== "string" || typeof body.expectedRevision !== "number") {
    return NextResponse.json({ error: { code: "command", message: "A command needs an id and the revision you are editing." } }, { status: 400 });
  }
  const { commandId, expectedRevision, ...rest } = body;
  const parsed = parseCommand(rest);
  if ("error" in parsed) {
    return NextResponse.json({ error: { code: "command", message: parsed.error } }, { status: 400 });
  }
  const { id } = await context.params;
  return fromStore(await store().command(id, user, commandId, expectedRevision, parsed));
}

import { NextResponse } from "next/server";
import { clientIp, fromStore, requireUser, store } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  if (!store().allow(`join:${clientIp(request)}`, 20, 10 * 60 * 1000)) {
    return NextResponse.json({ error: { code: "rate", message: "Too many join attempts. Wait a moment and try again." } }, { status: 429 });
  }
  const body = (await request.json().catch(() => null)) as { code?: unknown; role?: unknown } | null;
  const code = typeof body?.code === "string" ? body.code.trim().toUpperCase() : "";
  const role = body?.role === "display" ? "display" : body?.role === "player" ? "player" : null;
  if (!code || !role) {
    return NextResponse.json({ error: { code: "invalid", message: "Enter a game code and choose player or shared display." } }, { status: 400 });
  }
  return fromStore(await store().join(user, code, role));
}

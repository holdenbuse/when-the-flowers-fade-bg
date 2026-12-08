import { NextResponse } from "next/server";
import { clientIp, fromStore, requireUser, store } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  if (!store().allow(`recover:${clientIp(request)}`, 10, 10 * 60 * 1000)) {
    return NextResponse.json({ error: { code: "rate", message: "Too many recovery attempts." } }, { status: 429 });
  }
  const body = (await request.json().catch(() => null)) as { code?: unknown; recoveryCode?: unknown } | null;
  if (typeof body?.code !== "string" || typeof body.recoveryCode !== "string") {
    return NextResponse.json({ error: { code: "invalid", message: "Enter the game code and the recovery code." } }, { status: 400 });
  }
  return fromStore(await store().recover(user, body.code.trim().toUpperCase(), body.recoveryCode.trim().toUpperCase()));
}

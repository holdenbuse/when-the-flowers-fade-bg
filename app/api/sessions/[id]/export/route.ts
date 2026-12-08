import { NextResponse } from "next/server";
import { fromStore, requireUser, store } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;
  const { id } = await context.params;
  const sessions = store();
  await sessions.absorb(id);
  return fromStore(sessions.backup(id, user));
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  const body = (await request.json().catch(() => null)) as { backupId?: unknown } | null;
  if (typeof body?.backupId !== "string") {
    return NextResponse.json({ error: { code: "invalid", message: "Choose a server backup." } }, { status: 400 });
  }
  const { id } = await context.params;
  return fromStore(await store().restore(id, user, body.backupId));
}

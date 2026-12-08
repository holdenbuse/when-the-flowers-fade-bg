import { NextResponse } from "next/server";
import { fromStore, requireUser, store } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;
  const { id } = await context.params;
  const sessions = store();
  await sessions.absorb(id);
  return fromStore(sessions.snapshot(id, user));
}

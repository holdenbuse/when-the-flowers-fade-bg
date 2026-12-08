import { fromStore, requireUser, store } from "@/lib/server/http";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;
  const { id } = await context.params;
  return fromStore(await store().remove(id, user));
}

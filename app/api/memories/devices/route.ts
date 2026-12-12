import { fail, withProfile } from "@/lib/memories/http";
import { revokeDevice } from "@/lib/memories/service";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function DELETE(request: Request) {
  return withProfile(request, async ({ repo, token, profile }) => {
    try {
      const body = await request.json() as { deviceId?: string };
      if (!body.deviceId) return NextResponse.json({ error: { message: "Choose a device." } }, { status: 400 });
      await revokeDevice(repo, token, profile.id, body.deviceId, new Date().toISOString());
      return NextResponse.json({ revoked: true });
    } catch (error) {
      return fail(error);
    }
  });
}

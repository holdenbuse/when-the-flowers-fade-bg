import { fail, setActiveProfile, withProfile } from "@/lib/memories/http";
import { issueTransfer, redeemTransfer } from "@/lib/memories/service";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return withProfile(request, async ({ repo, token, profile }) => {
    try {
      const body = await request.json().catch(() => ({})) as { code?: string };
      const now = new Date().toISOString();
      const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
      if (body.code) {
        const linked = await redeemTransfer(repo, token, body.code, ip, now);
        await setActiveProfile(linked.id);
        return NextResponse.json({ profileId: linked.id, displayName: linked.displayName });
      }
      const issued = await issueTransfer(repo, token, profile.id, now);
      return NextResponse.json({
        code: issued.code,
        expiresAt: issued.expiresAt,
        warning: "This code works once and expires soon. It links a device to this profile. It is not a password for other profiles.",
      });
    } catch (error) {
      return fail(error);
    }
  });
}

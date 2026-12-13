import { fail, setActiveProfile, withProfile } from "@/lib/memories/http";
import { issueRecovery, recoverProfile } from "@/lib/memories/service";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return withProfile(request, async ({ repo, token, profile }) => {
    try {
      const body = await request.json().catch(() => ({})) as { code?: string };
      const now = new Date().toISOString();
      const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
      if (body.code) {
        const recovered = await recoverProfile(repo, token, body.code, ip, now);
        await setActiveProfile(recovered.id);
        return NextResponse.json({ profileId: recovered.id, displayName: recovered.displayName, replaced: true });
      }
      const code = await issueRecovery(repo, token, profile.id, now);
      return NextResponse.json({
        code,
        warning: "Clearing this browser's data can remove access unless you keep this recovery code or another linked device. Store it somewhere private. Anyone with the code can open this profile.",
      });
    } catch (error) {
      return fail(error);
    }
  });
}

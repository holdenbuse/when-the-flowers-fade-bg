import { fail, setActiveProfile, withProfile } from "@/lib/memories/http";
import { toBook } from "@/lib/memories/view";
import { memoriesStatus } from "@/lib/memories/runtime";
import { activateProfile, createAnotherProfile, latestJournal, removeProfile, updateProfile } from "@/lib/memories/service";
import type { ProfileRecord } from "@/lib/memories/types";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function preferencesOf(input: unknown): Partial<ProfileRecord["preferences"]> | undefined {
  if (!input || typeof input !== "object") return undefined;
  const value = input as Record<string, unknown>;
  const next: Partial<ProfileRecord["preferences"]> = {};
  if (typeof value.shareDisplayName === "boolean") next.shareDisplayName = value.shareDisplayName;
  if (typeof value.sharePortrait === "boolean") next.sharePortrait = value.sharePortrait;
  if (typeof value.shareAccountLevel === "boolean") next.shareAccountLevel = value.shareAccountLevel;
  return next;
}

export async function GET(request: Request) {
  return withProfile(request, async ({ repo, device, profile, profiles }) => {
    const [adventures, devices] = await repo.transaction(async (tx) => [await tx.listAdventures(profile.id), await tx.devicesForProfile(profile.id)] as const);
    return NextResponse.json({
      book: toBook(profile, adventures, devices, device.id, memoriesStatus()),
      profiles: profiles.map((entry) => ({ id: entry.id, displayName: entry.displayName, portraitId: entry.equipped.portraitId, publicCode: entry.publicCode })),
      activeId: profile.id,
    });
  });
}

export async function POST(request: Request) {
  return withProfile(request, async ({ repo, token }) => {
    try {
      const created = await createAnotherProfile(repo, token, new Date().toISOString());
      await setActiveProfile(created.id);
      return NextResponse.json({ profileId: created.id, displayName: created.displayName }, { status: 201 });
    } catch (error) {
      return fail(error);
    }
  });
}

export async function PATCH(request: Request) {
  return withProfile(request, async ({ repo, token, profile }) => {
    try {
      const body = await request.json() as {
        displayName?: string;
        portraitId?: string;
        titleId?: string | null;
        badgeIds?: string[];
        backgroundId?: string | null;
        borderId?: string | null;
        cardBackId?: string | null;
        themeId?: string | null;
        cursorId?: string | null;
        familiarId?: string | null;
        outfits?: Partial<Record<string, string | null>>;
        preferences?: unknown;
        switchTo?: string;
      };
      const now = new Date().toISOString();
      if (body.switchTo) {
        const next = await activateProfile(repo, token, body.switchTo);
        await setActiveProfile(next.id);
        return NextResponse.json({ profileId: next.id, displayName: next.displayName });
      }
      const equipped: Partial<ProfileRecord["equipped"]> = {};
      if ("titleId" in body) equipped.titleId = body.titleId ?? null;
      if (body.badgeIds) equipped.badgeIds = body.badgeIds;
      if ("backgroundId" in body) equipped.backgroundId = body.backgroundId ?? null;
      if ("borderId" in body) equipped.borderId = body.borderId ?? null;
      if ("cardBackId" in body) equipped.cardBackId = body.cardBackId ?? null;
      if ("themeId" in body) equipped.themeId = body.themeId ?? null;
      if ("cursorId" in body) equipped.cursorId = body.cursorId ?? null;
      if ("familiarId" in body) equipped.familiarId = body.familiarId ?? null;
      if (body.outfits) equipped.outfits = body.outfits;
      const updated = await updateProfile(repo, token, profile.id, {
        displayName: body.displayName,
        portraitId: body.portraitId,
        preferences: preferencesOf(body.preferences),
        equipped: Object.keys(equipped).length ? equipped : undefined,
      }, now);
      return NextResponse.json({ profileId: updated.id, displayName: updated.displayName });
    } catch (error) {
      return fail(error);
    }
  });
}

export async function DELETE(request: Request) {
  return withProfile(request, async ({ repo, token, profile, profiles }) => {
    try {
      const body = await request.json().catch(() => ({})) as { confirmation?: string; profileId?: string };
      const target = body.profileId || profile.id;
      await removeProfile(repo, token, target, body.confirmation ?? "");
      const remaining = profiles.find((entry) => entry.id !== target);
      if (remaining && target === profile.id) await setActiveProfile(remaining.id);
      return NextResponse.json({ deleted: true, activeId: remaining?.id ?? null });
    } catch (error) {
      return fail(error);
    }
  });
}

export async function journalResponse(request: Request, sessionId: string) {
  return withProfile(request, async ({ repo, profile }) => {
    const journal = await latestJournal(repo, profile.id, sessionId);
    return NextResponse.json({ journal });
  });
}

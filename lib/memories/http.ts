import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { rememberDeviceLink } from "@/lib/memories/device-link";
import { createDevice, openSession } from "@/lib/memories/service";
import { memoriesRepository, memoriesStatus } from "@/lib/memories/runtime";
import { ACTIVE_COOKIE, DEVICE_COOKIE, deviceCookieOptions, deviceHash, generateSecret, sameOrigin } from "@/lib/memories/security";
import type { MemoriesRepository } from "@/lib/memories/repository";
import type { DeviceRecord, ProfileRecord } from "@/lib/memories/types";
import { MemoriesError } from "@/lib/memories/types";

export interface MemoryContext {
  repo: MemoriesRepository;
  token: string;
  device: DeviceRecord;
  profile: ProfileRecord;
  profiles: ProfileRecord[];
}

export async function withProfile(request: Request, handler: (ctx: MemoryContext) => Promise<NextResponse>): Promise<NextResponse> {
  if (request.method !== "GET" && request.method !== "HEAD" && !sameOrigin(request)) {
    return NextResponse.json({ error: { message: "This request was rejected." } }, { status: 403 });
  }
  try {
    const jar = await cookies();
    const repo = memoriesRepository();
    const now = new Date().toISOString();
    let token = jar.get(DEVICE_COOKIE)?.value;
    const options = deviceCookieOptions();
    if (!token) {
      token = generateSecret();
      const created = await createDevice(repo, token, "This browser", now);
      jar.set(DEVICE_COOKIE, token, options);
      jar.set(ACTIVE_COOKIE, created.profile.id, options);
      return handler({ repo, token, device: created.device, profile: created.profile, profiles: [created.profile] });
    }
    const opened = await openSession(repo, token, jar.get(ACTIVE_COOKIE)?.value ?? null, now);
    if ("missing" in opened) {
      const created = await createDevice(repo, token, "This browser", now);
      jar.set(DEVICE_COOKIE, token, options);
      jar.set(ACTIVE_COOKIE, created.profile.id, options);
      return handler({ repo, token, device: created.device, profile: created.profile, profiles: [created.profile] });
    }
    if ("revoked" in opened) {
      token = generateSecret();
      const created = await createDevice(repo, token, "This browser", now);
      jar.set(DEVICE_COOKIE, token, options);
      jar.set(ACTIVE_COOKIE, created.profile.id, options);
      return handler({ repo, token, device: created.device, profile: created.profile, profiles: [created.profile] });
    }
    if (opened.created) await rememberDeviceLink(deviceHash(token), opened.profile.id);
    if (jar.get(ACTIVE_COOKIE)?.value !== opened.profile.id) jar.set(ACTIVE_COOKIE, opened.profile.id, options);
    return handler({ repo, token, device: opened.device, profile: opened.profile, profiles: opened.profiles });
  } catch (error) {
    if (error instanceof MemoriesError) return NextResponse.json({ error: { message: error.message, code: error.code } }, { status: error.status });
    const message = error instanceof Error && error.message ? error.message : "The Book of Memories could not be opened.";
    return NextResponse.json({ error: { message }, status: memoriesStatus() }, { status: 500 });
  }
}

export function fail(error: unknown): NextResponse {
  if (error instanceof MemoriesError) return NextResponse.json({ error: { message: error.message, code: error.code } }, { status: error.status });
  const message = error instanceof Error && error.message ? error.message : "That could not be saved.";
  return NextResponse.json({ error: { message } }, { status: 500 });
}

export async function setActiveProfile(profileId: string): Promise<void> {
  const jar = await cookies();
  jar.set(ACTIVE_COOKIE, profileId, deviceCookieOptions());
}

/** Profile id first, then the older digital cookie, so existing adventures still open. */
export async function playingControllers(request: Request): Promise<string[]> {
  const ids: string[] = [];
  try {
    await withProfile(request, async (ctx) => {
      ids.push(ctx.profile.id);
      return NextResponse.json({ ok: true });
    });
  } catch {
    // A missing progression store must not block an adventure that already exists.
  }
  const { digitalController } = await import("@/digital/server/http");
  const legacy = await digitalController();
  if (legacy && !ids.includes(legacy)) ids.push(legacy);
  return ids;
}
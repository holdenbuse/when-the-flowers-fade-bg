import { ensureDigitalController } from "@/digital/server/http";
import { fail, withProfile } from "@/lib/memories/http";
import { startLobby } from "@/lib/memories/launch";
import { ACCOUNT_CURVE } from "@/lib/memories/config";
import { shownLevel } from "@/lib/memories/levels";
import { memoriesRepository } from "@/lib/memories/runtime";
import { addLocalHero, chooseHero, clearSeat, configureLobby, enterLobby, exitLobby, lobbyCode, openLobby, readSettings, readyHero, shutLobby } from "@/lib/memories/service";
import { publicLobbyMember } from "@/lib/memories/view";
import { HERO_ORDER } from "@/digital/content/cards";
import type { HeroId } from "@/digital/engine/types";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

async function present(code: string) {
  const repo = memoriesRepository();
  const normalized = lobbyCode(code);
  return repo.transaction(async (tx) => {
    const lobby = await tx.getLobbyByCode(normalized);
    if (!lobby) return null;
    const members = [];
    for (const member of lobby.members) {
      const profile = await tx.getProfile(member.profileId);
      if (!profile) continue;
      const level = shownLevel(profile.accountXp, profile.peakLevel, ACCOUNT_CURVE).level;
      members.push({ ...publicLobbyMember(profile, level), joinedAt: member.joinedAt, lastSeenAt: member.lastSeenAt });
    }
    return {
      code: lobby.code,
      hostProfileId: lobby.hostProfileId,
      status: lobby.status,
      gameId: lobby.gameId,
      settings: lobby.settings,
      partySize: lobby.partySize,
      notice: lobby.notice,
      members,
      seats: lobby.seats.map((seat) => ({
        id: seat.id,
        heroId: seat.characterId,
        ready: seat.ready,
        local: seat.local,
        profileId: seat.profileId,
      })),
    };
  });
}

export async function POST(request: Request) {
  return withProfile(request, async ({ repo, profile }) => {
    try {
      const body = await request.json() as { settings?: unknown; partySize?: number; heroes?: unknown };
      const settings = readSettings(body.settings);
      const heroes = Array.isArray(body.heroes) ? body.heroes.filter((hero): hero is HeroId => typeof hero === "string" && HERO_ORDER.includes(hero as HeroId)) : [];
      const partySize = body.partySize ?? Math.max(1, heroes.length);
      const lobby = await openLobby(repo, profile.id, settings, partySize, heroes, new Date().toISOString());
      return NextResponse.json({ lobby: await present(lobby.code) }, { status: 201 });
    } catch (error) {
      return fail(error);
    }
  });
}

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code") ?? "";
  const lobby = code ? await present(code) : null;
  if (!lobby) return NextResponse.json({ error: { message: "That join code did not open a lobby." } }, { status: 404 });
  return NextResponse.json({ lobby });
}

export async function PATCH(request: Request) {
  return withProfile(request, async ({ repo, token, profile }) => {
    try {
      const body = await request.json() as { code?: string; action?: string; heroId?: string; seatId?: string; ready?: boolean; settings?: unknown; partySize?: number };
      const code = body.code ?? "";
      void token;
      if (body.action === "join") return NextResponse.json({ lobby: await present((await enterLobby(repo, code, profile.id, new Date().toISOString())).code) });
      if (body.action === "choose" && body.heroId && HERO_ORDER.includes(body.heroId as HeroId)) return NextResponse.json({ lobby: await present((await chooseHero(repo, code, profile.id, body.heroId as HeroId)).code) });
      if (body.action === "local" && body.heroId && HERO_ORDER.includes(body.heroId as HeroId)) return NextResponse.json({ lobby: await present((await addLocalHero(repo, code, profile.id, body.heroId as HeroId)).code) });
      if (body.action === "clear" && body.seatId) return NextResponse.json({ lobby: await present((await clearSeat(repo, code, profile.id, body.seatId)).code) });
      if (body.action === "ready") return NextResponse.json({ lobby: await present((await readyHero(repo, code, profile.id, Boolean(body.ready))).code) });
      if (body.action === "settings") return NextResponse.json({ lobby: await present((await configureLobby(repo, code, profile.id, readSettings(body.settings), body.partySize ?? 1)).code) });
      if (body.action === "leave") {
        await exitLobby(repo, code, profile.id);
        return NextResponse.json({ left: true });
      }
      if (body.action === "close") {
        await shutLobby(repo, code, profile.id);
        return NextResponse.json({ closed: true });
      }
      if (body.action === "start") return NextResponse.json(await startLobby(profile.id, code, await ensureDigitalController()));
      return NextResponse.json({ error: { message: "Choose a lobby action." } }, { status: 400 });
    } catch (error) {
      return fail(error);
    }
  });
}

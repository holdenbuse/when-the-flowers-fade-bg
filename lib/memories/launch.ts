import { createDigital } from "@/digital/server/sessions";
import { markStarted, markStarting, planStart, reopenLobby } from "@/lib/memories/lobby";
import { lobbyCode } from "@/lib/memories/service";
import { memoriesRepository } from "@/lib/memories/runtime";
import { MemoriesError } from "@/lib/memories/types";

export async function startLobby(profileId: string, code: string, browserId?: string): Promise<{ gameId: string; playerCount: number; characterCount: number }> {
  const repo = memoriesRepository();
  const prepared = await repo.transaction(async (tx) => {
    const lobby = await tx.getLobbyByCode(lobbyCode(code));
    if (!lobby) throw new MemoriesError("lobby", "That join code did not open a lobby.", 404);
    const plan = planStart(lobby, profileId);
    const starting = markStarting(lobby);
    await tx.saveLobby(starting, lobby.revision);
    return { plan, lobby: starting };
  });
  try {
    const created = await createDigital({
      controllerId: profileId,
      hostProfileId: profileId,
      browserId,
      settings: prepared.lobby.settings,
      assigned: prepared.plan.seats.map((seat) => ({ id: seat.id, heroId: seat.heroId, controllerId: seat.controllerId })),
    });
    await repo.transaction(async (tx) => {
      const lobby = await tx.getLobby(prepared.lobby.id);
      if (!lobby) return;
      const started = markStarted(lobby, created.id);
      await tx.saveLobby(started, lobby.revision);
    });
    return { gameId: created.id, playerCount: prepared.plan.playerCount, characterCount: prepared.plan.characterCount };
  } catch (error) {
    await repo.transaction(async (tx) => {
      const lobby = await tx.getLobby(prepared.lobby.id);
      if (!lobby || lobby.status !== "starting") return;
      const reopened = reopenLobby(lobby, "The adventure did not start. Confirm the heroes and try again.");
      await tx.saveLobby(reopened, lobby.revision);
    }).catch(() => undefined);
    throw error;
  }
}

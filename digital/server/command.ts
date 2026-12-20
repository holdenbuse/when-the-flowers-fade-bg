import type { Command } from "@/digital/engine/types";

const TYPES = new Set(["retreat", "play", "strike", "defend", "move", "restore", "decide", "discard", "delay", "progress", "rescue", "finish", "buy", "retire", "evolve", "trigger", "inspect", "react", "pass", "answer", "risk", "cleanse", "gift", "surrender", "continue", "pause", "travel", "unequip", "harmony", "claim", "browse", "story", "endless", "signature", "fusion"]);

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 && value.length < 80 ? value : undefined;
}

export function parseCommand(body: unknown): { command: Command; seatId: string } | { error: string } {
  if (!body || typeof body !== "object") return { error: "Send a command." };
  const record = body as { command?: unknown; seatId?: unknown };
  const seatId = text(record.seatId);
  if (!seatId) return { error: "Choose a seat." };
  const command = record.command;
  if (!command || typeof command !== "object") return { error: "That command is incomplete." };
  const raw = command as Record<string, unknown>;
  const id = text(raw.id);
  const type = text(raw.type);
  if (!id || !type || !TYPES.has(type)) return { error: "That command is not part of the digital rules." };
  if (type === "play" || type === "trigger") {
    const cardIid = text(raw.cardIid);
    if (!cardIid) return { error: "Choose a card." };
    return { seatId, command: { id, type, cardIid, enemyId: text(raw.enemyId), allyId: text(raw.allyId), spendPetal: raw.spendPetal === true, choiceId: text(raw.choiceId) } };
  }
  if (type === "strike") {
    const enemyId = text(raw.enemyId);
    if (!enemyId) return { error: "Choose an enemy." };
    return { seatId, command: { id, type, enemyId } };
  }
  if (type === "move" || type === "travel") {
    const roomId = text(raw.roomId);
    if (!roomId) return { error: "Choose a room." };
    return { seatId, command: { id, type, roomId } };
  }
  if (type === "rescue") {
    const allyId = text(raw.allyId);
    if (!allyId) return { error: "Choose an ally." };
    return { seatId, command: { id, type, allyId } };
  }
  if (type === "gift") {
    const allyId = text(raw.allyId);
    if (!allyId) return { error: "Choose an ally." };
    const amount = raw.amount === undefined ? undefined : Number(raw.amount);
    if (amount !== undefined && (!Number.isInteger(amount) || amount < 1 || amount > 15)) return { error: "Choose how much Essence to give." };
    return { seatId, command: { id, type, allyId, ...(amount !== undefined ? { amount } : {}) } };
  }
  if (type === "unequip") {
    const cardIid = text(raw.cardIid);
    if (!cardIid) return { error: "Choose an item." };
    return { seatId, command: { id, type, cardIid } };
  }
  if (type === "harmony") {
    const amount = raw.amount === 2 || raw.amount === 3 || raw.amount === 5 || raw.amount === 6 ? raw.amount : undefined;
    if (!amount) return { error: "Choose 2, 3, 5, or 6 Harmony." };
    return { seatId, command: { id, type, amount, enemyId: text(raw.enemyId) } };
  }
  if (type === "claim") {
    const optionId = text(raw.optionId);
    if (!optionId) return { error: "Choose a treasure." };
    return { seatId, command: { id, type, optionId } };
  }
  if (type === "story") {
    const optionId = text(raw.optionId);
    if (!optionId) return { error: "Choose a story answer." };
    return { seatId, command: { id, type: "story", optionId } };
  }
  if (type === "browse") return { seatId, command: { id, type, open: raw.open === true } };
  if (type === "buy" || type === "evolve") {
    const offerId = text(raw.offerId);
    if (!offerId) return { error: "Choose an offer." };
    return { seatId, command: { id, type, offerId } };
  }
  if (type === "retire" || type === "react" || type === "cleanse") {
    const cardIid = text(raw.cardIid);
    if (!cardIid) return { error: "Choose a card." };
    return { seatId, command: { id, type, cardIid } };
  }
  if (type === "answer") {
    const optionId = text(raw.optionId);
    if (!optionId) return { error: "Choose an answer." };
    return { seatId, command: { id, type, optionId } };
  }
  if (type === "risk") {
    const optionId = raw.optionId === "take" || raw.optionId === "secure" || raw.optionId === "abandon" ? raw.optionId : undefined;
    if (!optionId) return { error: "Choose take, secure, or abandon." };
    return { seatId, command: { id, type, optionId } };
  }
  if (type === "pause") return { seatId, command: { id, type, paused: raw.paused !== false } };
  if (type === "endless") {
    const optionId = raw.optionId === "continue" || raw.optionId === "recover" || raw.optionId === "study" || raw.optionId === "finish" ? raw.optionId : undefined;
    if (!optionId) return { error: "Choose continue, recover, study, or finish." };
    return { seatId, command: { id, type, optionId } };
  }
  if (type === "signature") return { seatId, command: { id, type } };
  if (type === "fusion") {
    const optionId = text(raw.optionId);
    if (!optionId) return { error: "Choose a fusion." };
    return { seatId, command: { id, type, optionId } };
  }
  if (type === "decide") {
    const optionId = raw.optionId === "restore" || raw.optionId === "essence" || raw.optionId === "recover" || raw.optionId === "relic" ? raw.optionId : undefined;
    if (!optionId) return { error: "Choose what to do with the room." };
    return { seatId, command: { id, type, optionId } };
  }
  if (type === "discard") {
    const cardIid = text(raw.cardIid);
    if (!cardIid) return { error: "Choose a card." };
    return { seatId, command: { id, type, cardIid } };
  }
  if (type === "delay") {
    const enemyId = text(raw.enemyId);
    if (!enemyId) return { error: "Choose an enemy." };
    return { seatId, command: { id, type, enemyId } };
  }
  if (type === "retreat" || type === "defend" || type === "restore" || type === "progress" || type === "finish" || type === "inspect" || type === "pass" || type === "surrender" || type === "continue") {
    return { seatId, command: { id, type } };
  }
  return { error: "That command is not part of the digital rules." };
}

import type { Command } from "@/digital/engine/types";

const TYPES = new Set(["play", "strike", "defend", "move", "restore", "decide", "discard", "delay", "progress", "rescue", "finish", "buy", "retire", "evolve", "trigger", "inspect", "react", "pass", "answer", "risk", "cleanse", "gift", "surrender", "continue", "pause"]);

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
  if (type === "move") {
    const roomId = text(raw.roomId);
    if (!roomId) return { error: "Choose a room." };
    return { seatId, command: { id, type, roomId } };
  }
  if (type === "rescue" || type === "gift") {
    const allyId = text(raw.allyId);
    if (!allyId) return { error: "Choose an ally." };
    return { seatId, command: { id, type, allyId } };
  }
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
  if (type === "defend" || type === "restore" || type === "progress" || type === "finish" || type === "inspect" || type === "pass" || type === "surrender" || type === "continue") {
    return { seatId, command: { id, type } };
  }
  return { error: "That command is not part of the digital rules." };
}

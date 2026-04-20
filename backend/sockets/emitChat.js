/**
 * Push a new message to every conversation participant except the sender.
 * Uses personal user rooms (joined on socket "setup") so delivery works even when the chat UI is closed.
 */
export function emitMessageToRecipients(io, payload, senderId) {
  if (!io || !payload) return;
  const chat = payload.conversation;
  if (!chat) return;

  const participants = Array.isArray(chat.participants) ? chat.participants : [];
  const sid = String(senderId ?? "");

  for (const p of participants) {
    if (p == null) continue;
    const pid =
      typeof p === "object" ? String(p._id ?? "") : String(p);
    if (!pid || pid === "undefined" || pid === "null" || pid === sid) continue;
    io.to(pid).emit("message_received", payload);
  }
}

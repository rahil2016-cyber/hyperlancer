/**
 * Stable identity helpers for chat bubbles (sent = right/blue, received = left/white).
 * Handles string vs number ids, Mongo-style objects, and session user shapes.
 */

export function normalizeEntityId(value) {
  if (value == null || value === '') return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value).trim();
  if (typeof value === 'object') {
    if (value._id != null && value._id !== value) return normalizeEntityId(value._id);
    if (value.id != null && value.id !== value) return normalizeEntityId(value.id);
    if (typeof value.toString === 'function') {
      const t = value.toString();
      if (t && t !== '[object Object]') return t.trim();
    }
  }
  return '';
}

export function getSessionUserId(user) {
  if (!user) return '';
  return normalizeEntityId(user._id ?? user.id ?? user.uid);
}

export function getMessageSenderId(message) {
  if (!message) return '';
  const s = message.sender;
  if (s == null) return '';
  if (typeof s === 'string' || typeof s === 'number') return normalizeEntityId(s);
  if (typeof s === 'object') {
    return normalizeEntityId(s._id ?? s.id);
  }
  return '';
}

/** True when both ids refer to the same user (e.g. "12" vs 12). */
export function idsEqual(a, b) {
  const sa = normalizeEntityId(a);
  const sb = normalizeEntityId(b);
  if (!sa || !sb) return false;
  if (sa === sb) return true;
  const na = Number(sa);
  const nb = Number(sb);
  if (!Number.isNaN(na) && !Number.isNaN(nb) && sa === String(na) && sb === String(nb)) {
    return na === nb;
  }
  return false;
}

export function isMessageMine(message, user) {
  return idsEqual(getMessageSenderId(message), getSessionUserId(user));
}

/**
 * Ensures `message.sender` is always `{ _id: string, ... }` for UI logic.
 */
export function normalizeMessageShape(message) {
  if (!message) return message;
  const sid = getMessageSenderId(message);
  const prev = message.sender;
  if (typeof prev === 'object' && prev !== null) {
    return { ...message, sender: { ...prev, _id: sid || String(prev._id ?? prev.id ?? '') } };
  }
  return {
    ...message,
    sender: { _id: sid || String(prev ?? ''), name: 'User' }
  };
}

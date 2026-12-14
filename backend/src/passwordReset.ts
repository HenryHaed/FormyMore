type PasswordResetEntry = {
  code: string;
  usuarioId: number;
  expiresAt: number;
};

const resetCodes = new Map<string, PasswordResetEntry>();

function keyFor(email: string) {
  return email.trim().toLowerCase();
}

export function savePasswordResetCode(
  email: string,
  usuarioId: number,
  code: string,
  ttlMs = 15 * 60 * 1000
) {
  resetCodes.set(keyFor(email), {
    code,
    usuarioId,
    expiresAt: Date.now() + ttlMs,
  });
}

export function consumePasswordResetCode(email: string, code: string) {
  const key = keyFor(email);
  const entry = resetCodes.get(key);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    resetCodes.delete(key);
    return null;
  }
  if (entry.code !== code.trim()) return null;
  resetCodes.delete(key);
  return entry.usuarioId;
}

export function peekPasswordReset(email: string) {
  const entry = resetCodes.get(keyFor(email));
  if (!entry || entry.expiresAt < Date.now()) return null;
  return entry;
}

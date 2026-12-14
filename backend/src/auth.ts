import crypto from "crypto";
import { Request } from "express";
import { encryptBuffer, decryptBuffer } from "./crypto/files";
import type { Usuario } from "./entities/Usuario";

const PASSWORD_ALGORITHM = "pbkdf2_sha256";
const PASSWORD_ITERATIONS = 310000;
const PASSWORD_KEY_LENGTH = 32;
const TOKEN_TTL_SECONDS = 60 * 60 * 8;

type AuthTokenPayload = {
  sub: number;
  nombre: string;
  correo: string;
  exp: number;
};

function base64Url(input: Buffer | string) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function parseBase64Url(input: string) {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(normalized, "base64").toString("utf8");
}

function getAuthSecret() {
  return process.env.AUTH_SECRET || "dev-only-change-this-secret";
}

function sign(value: string) {
  return base64Url(
    crypto.createHmac("sha256", getAuthSecret()).update(value).digest()
  );
}

export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto
    .pbkdf2Sync(
      password,
      salt,
      PASSWORD_ITERATIONS,
      PASSWORD_KEY_LENGTH,
      "sha256"
    )
    .toString("hex");

  return `${PASSWORD_ALGORITHM}$${PASSWORD_ITERATIONS}$${salt}$${hash}`;
}

/** Reversible seal for vault-only recovery (never log plaintext). */
export function sealPassword(password: string) {
  return encryptBuffer(Buffer.from(password, "utf8")).toString("base64");
}

export function unsealPassword(sealed: string) {
  return decryptBuffer(Buffer.from(sealed, "base64")).toString("utf8");
}

export function applyPassword(usuario: Usuario, password: string) {
  usuario.contrasenaHash = hashPassword(password);
  usuario.contrasenaVault = sealPassword(password);
}

export function verifyPassword(password: string, storedHash: string) {
  const [algorithm, iterationsValue, salt, expectedHash] = storedHash.split("$");

  if (algorithm !== PASSWORD_ALGORITHM || !iterationsValue || !salt || !expectedHash) {
    return false;
  }

  const hash = crypto.pbkdf2Sync(
    password,
    salt,
    Number(iterationsValue),
    Buffer.from(expectedHash, "hex").length,
    "sha256"
  );
  const expected = Buffer.from(expectedHash, "hex");

  return expected.length === hash.length && crypto.timingSafeEqual(expected, hash);
}

export function createAuthToken(payload: Omit<AuthTokenPayload, "exp">) {
  const tokenPayload: AuthTokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
  };
  const encodedPayload = base64Url(JSON.stringify(tokenPayload));
  return `${encodedPayload}.${sign(encodedPayload)}`;
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  const [encodedPayload, signature] = token.split(".");

  if (!encodedPayload || !signature || sign(encodedPayload) !== signature) {
    return null;
  }

  try {
    const payload = JSON.parse(parseBase64Url(encodedPayload)) as AuthTokenPayload;
    if (!payload.sub || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function getBearerToken(req: Request) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return null;
  }
  return header.slice("Bearer ".length);
}

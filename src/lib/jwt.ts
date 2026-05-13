import { SignJWT, jwtVerify } from "jose";

export const COOKIE_NAME = "ttm_session";

function getJwtSecretBytes() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(userId: string, email: string) {
  return new SignJWT({ sub: userId, email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecretBytes());
}

export async function verifySessionToken(token: string) {
  const { payload } = await jwtVerify(token, getJwtSecretBytes());
  const sub = payload.sub;
  if (!sub || typeof sub !== "string") return null;
  return { userId: sub, email: payload.email as string | undefined };
}

/** Edge-safe: returns null if secret missing (caller treats as unauthenticated). */
export function getJwtSecretBytesOrNull(): Uint8Array | null {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;
  return new TextEncoder().encode(secret);
}

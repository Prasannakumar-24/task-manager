import { cookies } from "next/headers";
import { COOKIE_NAME, verifySessionToken } from "./jwt";
import { prisma } from "./prisma";
import { HttpError } from "./http";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
};

export async function getSession(): Promise<SessionUser | null> {
  const token = cookies().get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const payload = await verifySessionToken(token);
    if (!payload) return null;
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, name: true },
    });
    return user;
  } catch {
    return null;
  }
}

export async function requireSession(): Promise<SessionUser> {
  const user = await getSession();
  if (!user) throw new HttpError(401, "Unauthorized");
  return user;
}

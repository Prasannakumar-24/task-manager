import { prisma } from "@/lib/prisma";
import { COOKIE_NAME, createSessionToken } from "@/lib/jwt";
import { hashPassword } from "@/lib/password";
import { sessionCookieOptions } from "@/lib/cookies";
import { registerSchema } from "@/lib/schemas";
import { HttpError, jsonError, jsonOk } from "@/lib/http";
import { readJsonBody } from "@/lib/read-json-body";

export async function POST(req: Request) {
  try {
    const body = await readJsonBody(req);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ");
      return jsonError(msg || "Invalid input", 400);
    }
    const { email, password, name } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return jsonError("Email already registered", 409);
    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { email, passwordHash, name },
      select: { id: true, email: true, name: true, createdAt: true },
    });
    const token = await createSessionToken(user.id, user.email);
    const res = jsonOk({ user });
    res.cookies.set(COOKIE_NAME, token, sessionCookieOptions);
    return res;
  } catch (e) {
    if (e instanceof HttpError) return jsonError(e.message, e.status);
    if (e instanceof Error && e.message === "JWT_SECRET is not set") {
      return jsonError("Server misconfiguration", 500);
    }
    console.error(e);
    const hint =
      process.env.NODE_ENV === "development" && e instanceof Error
        ? e.message
        : "Registration failed";
    return jsonError(hint, 500);
  }
}

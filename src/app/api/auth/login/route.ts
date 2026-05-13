import { prisma } from "@/lib/prisma";
import {
  COOKIE_NAME,
  createSessionToken,
} from "@/lib/jwt";
import { verifyPassword } from "@/lib/password";
import { sessionCookieOptions } from "@/lib/cookies";
import { loginSchema } from "@/lib/schemas";
import { HttpError, jsonError, jsonOk } from "@/lib/http";
import { readJsonBody } from "@/lib/read-json-body";

export async function POST(req: Request) {
  try {
    const body = await readJsonBody(req);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ");
      return jsonError(msg || "Invalid input", 400);
    }
    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return jsonError("Invalid email or password", 401);
    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) return jsonError("Invalid email or password", 401);
    const token = await createSessionToken(user.id, user.email);
    const res = jsonOk({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
      },
    });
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
        : "Login failed";
    return jsonError(hint, 500);
  }
}

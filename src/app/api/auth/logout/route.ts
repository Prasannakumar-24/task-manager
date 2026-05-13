import { COOKIE_NAME } from "@/lib/jwt";
import { sessionCookieOptions } from "@/lib/cookies";
import { jsonOk } from "@/lib/http";

export async function POST() {
  const res = jsonOk({ ok: true });
  res.cookies.set(COOKIE_NAME, "", { ...sessionCookieOptions, maxAge: 0 });
  return res;
}

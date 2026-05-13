import { getSession } from "@/lib/session";
import { jsonError, jsonOk } from "@/lib/http";

export async function GET() {
  const user = await getSession();
  if (!user) return jsonError("Unauthorized", 401);
  return jsonOk({ user });
}

import { HttpError } from "./http";

/** Parse JSON body; avoids unhandled rejections from `req.json()` on empty or invalid JSON. */
export async function readJsonBody(req: Request): Promise<unknown> {
  const text = await req.text();
  if (!text.trim()) throw new HttpError(400, "Request body is required");
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new HttpError(400, "Invalid JSON");
  }
}

import { NextResponse } from "next/server";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function catchHttp(e: unknown): Response {
  if (e instanceof HttpError) return jsonError(e.message, e.status);
  console.error(e);
  return jsonError("Internal server error", 500);
}

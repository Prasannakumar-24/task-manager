import { NextResponse } from "next/server";

/** Lightweight check for load balancers (e.g. Railway). Does not hit the database. */
export async function GET() {
  return NextResponse.json({ ok: true, service: "team-task-manager" });
}

/**
 * Prisma 5 + @prisma/client expects a direct Postgres URL (`postgresql://` or `postgres://`).
 * `prisma+postgres://` routes through Prisma's HTTP layer and fails with "fetch failed" if
 * `npx prisma dev` (or the matching tunnel) is not running.
 */
const DIRECT_PG = /^(postgresql|postgres):\/\//i;
const HTTP_TUNNEL = /^prisma(\+postgres)?:\/\//i;

let warnedNonDirectUrl = false;

export function warnIfDatabaseUrlNeedsPrismaDevTunnel(): void {
  if (warnedNonDirectUrl) return;
  const url = process.env.DATABASE_URL;
  if (!url || DIRECT_PG.test(url)) return;
  if (!HTTP_TUNNEL.test(url)) return;
  warnedNonDirectUrl = true;
  console.warn(
    "[prisma] DATABASE_URL uses prisma+postgres (HTTP tunnel). Start `npx prisma dev` in another terminal, or use a direct `postgresql://...` URL (Docker / Railway / local Postgres)."
  );
}

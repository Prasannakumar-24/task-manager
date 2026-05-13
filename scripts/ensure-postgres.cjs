/**
 * Ensures Postgres is reachable: optionally runs `docker compose up -d`, waits for TCP, runs migrations.
 * Usage: node scripts/ensure-postgres.cjs
 */
const { execSync } = require("child_process");
const net = require("net");
const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, "..", ".env"),
  override: true,
});

function parseHostPort(databaseUrl) {
  try {
    const u = new URL(databaseUrl.replace(/^postgresql:/, "http:"));
    return {
      host: u.hostname || "localhost",
      port: Number(u.port || 5432),
    };
  } catch {
    return { host: "localhost", port: 5432 };
  }
}

function waitForPort(host, port, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    function attempt() {
      const socket = net.createConnection({ host, port }, () => {
        socket.end();
        resolve();
      });
      socket.on("error", () => {
        socket.destroy();
        if (Date.now() >= deadline) {
          reject(
            new Error(
              `Could not connect to ${host}:${port} within ${timeoutMs}ms`,
            ),
          );
        } else {
          setTimeout(attempt, 400);
        }
      });
    }
    attempt();
  });
}

function portOpen(host, port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port }, () => {
      socket.end();
      resolve(true);
    });
    socket.on("error", () => resolve(false));
  });
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url || !url.startsWith("postgresql://")) {
    console.error(
      "DATABASE_URL must be a postgresql:// connection string in .env",
    );
    process.exit(1);
  }
  const { host, port } = parseHostPort(url);
  const root = path.join(__dirname, "..");

  if (await portOpen(host, port)) {
    console.log(`Postgres is already reachable at ${host}:${port}`);
  } else {
    console.log(`Postgres not reachable at ${host}:${port}. Trying Docker...`);
    try {
      execSync("docker compose up -d", {
        cwd: root,
        stdio: "inherit",
        shell: true,
      });
    } catch {
      console.error(`
Could not start Postgres automatically.

Do ONE of the following:
  1) Install Docker Desktop, then run:  npm run db:ensure
  2) Or start Postgres yourself on ${host}:${port} (match DATABASE_URL in .env)
  3) Or use a free cloud Postgres (e.g. neon.tech), paste its connection string as DATABASE_URL in .env,
     then run:  npx prisma migrate deploy

Then restart: npm run dev
`);
      process.exit(1);
    }
    console.log("Waiting for Postgres to accept connections...");
    try {
      await waitForPort(host, port, 45000);
    } catch (e) {
      console.error(e.message || e);
      process.exit(1);
    }
  }

  console.log("Applying Prisma migrations...");
  execSync("npx prisma migrate deploy", { cwd: root, stdio: "inherit", shell: true });
  console.log("Database ready.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

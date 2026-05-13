import { config as loadEnv } from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Project .env must win over machine-level DATABASE_URL / JWT_SECRET (Next default is no override).
loadEnv({ path: path.resolve(__dirname, ".env"), override: true });
loadEnv({ path: path.resolve(__dirname, ".env.local"), override: true });

/** @type {import('next').NextConfig} */
const nextConfig = {};

export default nextConfig;

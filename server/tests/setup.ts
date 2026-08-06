import { execSync } from "node:child_process";
import path from "node:path";

// Tests run against a real Postgres database (the app targets Postgres in
// production — see docs/DEPLOYMENT.md). Defaults to a local instance;
// override TEST_DATABASE_URL in CI or when developing without local
// Postgres (e.g. point it at a free Neon branch).
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5432/pvip_test";
process.env.JWT_SECRET = "test-secret";

// --force-reset drops and recreates the schema so every test run starts
// from a clean, migration-verified database (mirrors the previous
// delete-the-sqlite-file-every-run behavior).
execSync("npx prisma migrate reset --force --skip-seed", {
  cwd: path.join(__dirname, ".."),
  env: process.env,
  stdio: "inherit",
});

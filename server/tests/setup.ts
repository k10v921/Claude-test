import { execSync } from "node:child_process";
import { existsSync, unlinkSync } from "node:fs";
import path from "node:path";

const testDbPath = path.join(__dirname, "test.db");
process.env.DATABASE_URL = `file:${testDbPath}`;
process.env.JWT_SECRET = "test-secret";

if (existsSync(testDbPath)) unlinkSync(testDbPath);

execSync("npx prisma migrate deploy", {
  cwd: path.join(__dirname, ".."),
  env: process.env,
  stdio: "inherit",
});

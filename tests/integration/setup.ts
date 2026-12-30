import "dotenv/config"; // loads your local .env, which is where TEST_DATABASE_URL lives
import { existsSync, readFileSync } from "node:fs";
import { parse } from "dotenv";
import { vi } from "vitest";

// ---- 1. Use the TEST database, and refuse to run against a real one ----
const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl) {
  throw new Error(
    "TEST_DATABASE_URL is not set. Integration tests need their own database (a Neon branch " +
      "called 'test', or the Postgres service in CI). See docs/testing.md.",
  );
}

// The tests create and delete companies. Never let them touch the database the app uses.
if (existsSync(".env")) {
  const local = parse(readFileSync(".env"));
  if (testUrl === local.DATABASE_URL || testUrl === local.DIRECT_URL) {
    throw new Error("TEST_DATABASE_URL is the same as DATABASE_URL / DIRECT_URL. Use a separate test database.");
  }
}

// The app's Prisma client reads DATABASE_URL when it is first imported (after this file runs)
process.env.DATABASE_URL = testUrl;
process.env.DIRECT_URL = testUrl;

// Tests must NEVER write to the real photo bucket. Remove its variables so the storage module uses its
// local folder (.local-photos, ignored by Git) instead, even when your .env has real credentials.
for (const name of [
  "STORAGE_ENDPOINT", "STORAGE_REGION", "STORAGE_ACCESS_KEY_ID", "STORAGE_SECRET_ACCESS_KEY", "STORAGE_BUCKET",
  "AWS_ENDPOINT_URL_S3", "AWS_REGION", "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY",
]) {
  delete process.env[name];
}

// ---- 2. Replace ONLY the sign-in step ----
// Route handlers call requireApiUser() to learn who is signed in. The tests decide who that is
// (see signInAs in helpers.ts). Everything else is the real code: route, validation, service,
// repository and the database.
vi.mock("@/server/auth/session", () => ({ requireApiUser: vi.fn() }));

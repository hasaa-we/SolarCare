import "server-only";
import { createHash, randomBytes } from "node:crypto";

// Report links are secrets. The token is 256 random bits (43 characters), far too many to guess.
// Only the SHA-256 hash is stored, so a copy of the database cannot be used to open a report.
// (A fast hash is correct here: the token is random, unlike a password a person chose.)
export const generateToken = (): string => randomBytes(32).toString("base64url");
export const hashToken = (token: string): string => createHash("sha256").update(token).digest("hex");

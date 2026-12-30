import { fail, ok } from "@/lib/api-response";
import { snapshotSchema } from "@/lib/monitoring";
import { AppError, handleRouteError } from "@/server/errors";
import { gatewayExists, recordSnapshot } from "@/server/repositories/monitoring.repository";
import { hashToken } from "@/server/tokens";

async function readPayload(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 64 * 1024) {
        await reader.cancel();
        throw new AppError("TOO_LARGE", "Reading exceeds 64 KiB", 413);
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { return null; }
}

export async function POST(request: Request) {
  try {
    const token = /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(request.headers.get("authorization") ?? "")?.[1];
    const digest = token && hashToken(token);
    if (!digest || !await gatewayExists(digest)) return fail("UNAUTHENTICATED", "Invalid monitoring credential", 401);
    const result = snapshotSchema.safeParse(await readPayload(request));
    if (!result.success) return fail("INVALID_READING", "Check the timestamp, readings and alarm fields.", 400);
    if (Date.parse(result.data.observedAt) > Date.now() + 60_000) return fail("INVALID_TIME", "Device time is in the future.", 400);
    return ok({ updated: await recordSnapshot(digest, result.data) });
  } catch (error) { return handleRouteError(error); }
}

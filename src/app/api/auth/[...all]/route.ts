import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/server/auth/auth";

const handler = toNextJsHandler(auth);

export const GET = handler.GET;

export async function POST(request: Request) {
  // Public sign-up is disabled: accounts are only created by our own
  // /api/register route, which also creates the Business.
  if (new URL(request.url).pathname.endsWith("/sign-up/email")) {
    return Response.json(
      { error: { code: "NOT_FOUND", message: "Not found" } },
      { status: 404 },
    );
  }
  return handler.POST(request);
}
import { handleMcpRequest, mcpOptions } from "@/server/mcp/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;
export const POST = handleMcpRequest;
// Auth discovery still returns a challenge on GET. Authenticated GETs are 405:
// transport is stateless, with no server-side MCP sessions to resume or delete.
export const GET = handleMcpRequest;
export const OPTIONS = mcpOptions;

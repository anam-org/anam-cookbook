import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createMcpServer } from "@/lib/mcp-server";
import { readToken } from "@/lib/tokens";

// Anam calls this route, not the browser, so there is no cookie to read. The
// Authorization header says which user the call is for.
export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer /i, "");
  const userId = readToken(token, "mcp");
  if (!userId) return Response.json({ error: "Invalid or expired token" }, { status: 401 });

  // A new server for every request keeps users apart and needs no shared state.
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await createMcpServer(userId).connect(transport);
  return transport.handleRequest(request);
}

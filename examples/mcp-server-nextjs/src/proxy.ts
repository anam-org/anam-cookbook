import { NextResponse, type NextRequest } from "next/server";

// Your tunnel makes the whole development server public. This leaves only the
// MCP server reachable from outside. You don't need this file in production.
export function proxy(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  const isAllowed =
    process.env.NODE_ENV === "production" || isLocal || request.nextUrl.pathname === "/api/mcp";
  return isAllowed ? NextResponse.next() : new NextResponse("Not found", { status: 404 });
}

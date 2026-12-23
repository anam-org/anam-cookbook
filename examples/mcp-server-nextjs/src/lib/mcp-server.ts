import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { listBookings, moveBooking } from "@/lib/bookings";

const text = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value) }],
});

/** An MCP server that can only see and change one user's bookings. */
export function createMcpServer(userId: string) {
  const server = new McpServer({ name: "harbour-yoga", version: "1.0.0" });

  server.registerTool(
    "list_bookings",
    {
      description:
        "The signed-in person's yoga bookings, with the other times each class runs. Call this before answering a question about their bookings and before moving one.",
      annotations: { readOnlyHint: true },
    },
    async () => text(listBookings(userId)),
  );

  server.registerTool(
    "move_booking",
    {
      description:
        "Moves one of the signed-in person's bookings to another time. Only call it after they have agreed to the new time.",
      inputSchema: {
        bookingId: z.string().describe("A bookingId from list_bookings"),
        slotId: z.string().describe("A slotId from that booking's canMoveTo"),
      },
      annotations: { destructiveHint: false, idempotentHint: true },
    },
    async ({ bookingId, slotId }) => text(moveBooking(userId, bookingId, slotId)),
  );

  return server;
}

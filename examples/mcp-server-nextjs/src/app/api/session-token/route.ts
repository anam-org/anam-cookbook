import { buildSystemPrompt, persona } from "@/config/persona";
import { currentUser } from "@/lib/session";
import { createToken } from "@/lib/tokens";

const unavailable = () =>
  Response.json({ error: "The assistant is unavailable right now." }, { status: 502 });

export async function POST() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });

  // The token has to last as long as the call, or the tools stop working partway.
  const minutes = persona.maxSessionLengthSeconds / 60 + 10;
  const mcpToken = createToken(user.id, "mcp", minutes);

  try {
    const response = await fetch("https://api.anam.ai/v1/auth/session-token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.ANAM_API_KEY}`,
      },
      body: JSON.stringify({
        // The SDK retries a failed start, so allow three.
        maxSessions: 3,
        personaConfig: {
          ...persona,
          systemPrompt: buildSystemPrompt(user.name),
          initialMessage: `Hi ${user.name}, I'm Robin, Harbour Yoga's AI assistant. Want to check or move a booking?`,
          tools: [
            {
              type: "server",
              subtype: "mcp",
              name: "bookings",
              description: "Harbour Yoga's booking system",
              url: process.env.MCP_SERVER_URL,
              headers: { Authorization: `Bearer ${mcpToken}` },
              allowedTools: ["list_bookings", "move_booking"],
              toolTimeoutSeconds: 10,
            },
          ],
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      // Anam says what was wrong, such as FEATURE_NOT_ENABLED. Keep it in your logs.
      console.error("Anam refused the session token:", response.status, await response.text());
      return unavailable();
    }
    const { sessionToken } = await response.json();
    return Response.json({ sessionToken });
  } catch (error) {
    console.error("Couldn't reach Anam:", error);
    return unavailable();
  }
}

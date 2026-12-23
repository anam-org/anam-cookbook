# A persona that uses an MCP server

A small Next.js app for a made-up yoga studio. Robin, an Anam persona, reads and moves bookings through the app's own MCP server. Each session carries a token for the signed-in user, so Robin only reaches that person's bookings.

It goes with the recipe [Give your persona an MCP server](https://anam.ai/cookbook/mcp-server-persona).

## Setup

You'll need Node.js 22.18 or later, pnpm 10.26 or later, an API key from [Anam Lab](https://lab.anam.ai) and [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) or another tunnel. MCP server tools also have to be available to your Anam organization.

1. Install the packages and create your settings file:

```bash
pnpm install
cp .env.example .env.local
```

2. Start a tunnel in a second terminal and leave it running:

```bash
cloudflared tunnel --url http://localhost:3000
```

3. Fill in `.env.local`. `MCP_SERVER_URL` is the tunnel's address with `/api/mcp` on the end.

4. Start the app, then check that the MCP server answers through the tunnel:

```bash
pnpm dev
pnpm check-mcp
```

5. Open [http://localhost:3000](http://localhost:3000), sign in as Ada, and click **Talk to Robin**.

## Files

- `src/lib/bookings.ts` holds the data and the two operations, both limited to one user.
- `src/lib/mcp-server.ts` offers those operations as MCP tools, and `src/app/api/mcp/route.ts` serves them.
- `src/lib/tokens.ts` signs and checks the tokens that say who the user is.
- `src/app/api/session-token/route.ts` starts a session with the user's own token.
- `src/components/Assistant.tsx` runs the call and refreshes the page when a booking moves.
- `src/proxy.ts` hides everything except the MCP server from the tunnel during development.

The sign-in is a stand-in that trusts whoever clicks the button. Replace it before you put this online.

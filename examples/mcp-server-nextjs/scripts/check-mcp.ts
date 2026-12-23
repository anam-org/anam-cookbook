// Connects to your MCP server the way Anam will, through its public address.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createToken } from "../src/lib/tokens.ts";

const client = new Client({ name: "check-mcp", version: "1.0.0" });
await client.connect(
  new StreamableHTTPClientTransport(new URL(process.env.MCP_SERVER_URL!), {
    requestInit: { headers: { Authorization: `Bearer ${createToken("ada", "mcp", 5)}` } },
  }),
);

const { tools } = await client.listTools();
console.log("Tools:", tools.map((tool) => tool.name).join(", "));
const result = await client.callTool({ name: "list_bookings" });
console.log("Ada's bookings:", JSON.stringify(result.content));
await client.close();

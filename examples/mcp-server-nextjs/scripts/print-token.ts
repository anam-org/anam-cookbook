// Prints a one-day token for a demo user, for a connection you save in Anam Lab.
import { createToken } from "../src/lib/tokens.ts";

const userId = process.argv[2];
if (!userId) {
  console.error("Usage: pnpm -s mcp-token ada");
  process.exit(1);
}
console.log(createToken(userId, "mcp", 24 * 60));

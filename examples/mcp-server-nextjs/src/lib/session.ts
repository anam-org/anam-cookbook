import { cookies } from "next/headers";
import { users } from "@/lib/bookings";
import { readToken } from "@/lib/tokens";

/** The signed-in user, or null. Replace this with your own auth. */
export async function currentUser() {
  const id = readToken((await cookies()).get("session")?.value, "app");
  return id && users[id] ? { id, name: users[id] } : null;
}

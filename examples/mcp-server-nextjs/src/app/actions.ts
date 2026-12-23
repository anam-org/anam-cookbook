"use server";

import { cookies } from "next/headers";
import { users } from "@/lib/bookings";
import { createToken } from "@/lib/tokens";

// A stand-in for real sign-in: it trusts whoever clicks the button.
export async function signIn(formData: FormData) {
  const id = String(formData.get("user"));
  if (!users[id]) return;
  (await cookies()).set("session", createToken(id, "app", 8 * 60), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}

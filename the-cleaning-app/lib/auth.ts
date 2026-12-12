import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { createHash } from "node:crypto";
import { q1 } from "./db";

export const SESSION_COOKIE = "tca_session";
const MAX_AGE = 60 * 60 * 24 * 90; // 90 days - he's on a ladder, not at a desk

function secret() {
  const s =
    process.env.SESSION_SECRET ||
    createHash("sha256").update("tca:" + (process.env.DATABASE_URL || process.env.POSTGRES_URL || "dev")).digest("hex");
  return new TextEncoder().encode(s);
}

export type SessionUser = { id: number; email: string; name: string; role: string };

export async function createSession(userId: number) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function currentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const uid = Number(payload.uid);
    if (!uid) return null;
    return await q1<SessionUser>(`SELECT id, email, name, role FROM users WHERE id = $1`, [uid]);
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<SessionUser> {
  const u = await currentUser();
  if (!u) redirect("/login");
  return u;
}

import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { env } from "@/lib/env";

export type AuthClaims = { sub: string; userId: string; role: "FREE" | "PAID" | "ADMIN"; accountType: "GUEST" | "FARMER"; username: string };
const key = () => new TextEncoder().encode(env.JWT_SECRET);

export async function signAuthToken(claims: AuthClaims) {
  return new SignJWT(claims).setProtectedHeader({ alg: "HS256" }).setSubject(claims.sub).setIssuedAt().setExpirationTime(env.JWT_EXPIRES_IN).sign(key());
}

export async function verifyAuthToken(token: string) {
  const { payload } = await jwtVerify(token, key());
  return payload as unknown as AuthClaims;
}

export function cookieNameFor(role: string, accountType: string) {
  if (role === "ADMIN") return "admin_auth_token";
  return accountType === "FARMER" ? "farmer_auth_token" : "guest_auth_token";
}

export async function getSession() {
  const jar = await cookies();
  for (const name of ["admin_auth_token", "farmer_auth_token", "guest_auth_token"]) {
    const token = jar.get(name)?.value;
    if (!token) continue;
    try { return await verifyAuthToken(token); } catch { }
  }
  return null;
}

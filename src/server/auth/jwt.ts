import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/env";

// Parity with JwtService.java: HS256, claims sub/userId/role/accountType,
// and one HttpOnly cookie per area (admin/farmer/guest).
export const ADMIN_COOKIE_NAME = "admin_auth_token";
export const FARMER_COOKIE_NAME = "farmer_auth_token";
export const GUEST_COOKIE_NAME = "guest_auth_token";
export const ALL_COOKIE_NAMES = [ADMIN_COOKIE_NAME, FARMER_COOKIE_NAME, GUEST_COOKIE_NAME] as const;

export type UserRole = "FREE" | "PAID" | "ADMIN";
export type AccountType = "GUEST" | "FARMER";

export type AuthClaims = {
  sub: string;
  userId: string;
  role: UserRole;
  accountType: AccountType;
};

const key = () => new TextEncoder().encode(env.JWT_SECRET);

export function getExpirationSeconds() {
  return Math.floor(env.JWT_EXPIRATION_MS / 1000);
}

export async function signAuthToken(claims: AuthClaims): Promise<string> {
  return new SignJWT({
    userId: claims.userId,
    role: claims.role,
    accountType: claims.accountType,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(`${getExpirationSeconds()}s`)
    .sign(key());
}

export async function verifyAuthToken(token: string): Promise<AuthClaims | null> {
  try {
    const { payload } = await jwtVerify(token, key());
    if (!payload.sub || !payload.userId) return null;
    return {
      sub: payload.sub,
      userId: String(payload.userId),
      role: payload.role as UserRole,
      accountType: payload.accountType as AccountType,
    };
  } catch {
    return null;
  }
}

export function cookieNameFor(role: UserRole, accountType: AccountType): string {
  if (role === "ADMIN") return ADMIN_COOKIE_NAME;
  return accountType === "FARMER" ? FARMER_COOKIE_NAME : GUEST_COOKIE_NAME;
}

export function cookieNameForArea(area: string | null | undefined): string | null {
  if (area === "admin") return ADMIN_COOKIE_NAME;
  if (area === "farmer") return FARMER_COOKIE_NAME;
  if (area === "guest") return GUEST_COOKIE_NAME;
  return null;
}

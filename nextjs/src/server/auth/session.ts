import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { prisma } from "@/server/db/prisma";
import { ALL_COOKIE_NAMES, verifyAuthToken, type AuthClaims } from "./jwt";
import { AccountBannedException, AuthenticationRequiredException, UnauthorizedActionException } from "@/lib/http/errors";

export type CurrentUser = {
  id: bigint;
  username: string;
  email: string;
  fullName: string;
  role: "FREE" | "PAID" | "ADMIN";
  accountType: "GUEST" | "FARMER";
  isBanned: boolean;
  preferredLanguage: string;
};

// JwtAuthenticationFilter parity:
// - /api/** accepts ONLY Authorization: Bearer (cookies deliberately ignored)
// - page routes read the path-bound per-area cookie
// - user is re-resolved from DB on every request so bans/role changes take effect immediately
export async function getCurrentUser(req: NextRequest): Promise<CurrentUser | null> {
  const isApi = req.nextUrl.pathname.startsWith("/api/");
  let token: string | undefined;

  if (isApi) {
    const header = req.headers.get("authorization");
    if (header?.startsWith("Bearer ")) token = header.slice(7).trim();
  } else {
    const jar = await cookies();
    const path = req.nextUrl.pathname;
    const preferred = path.startsWith("/admin")
      ? "admin_auth_token"
      : path.startsWith("/farmer")
        ? "farmer_auth_token"
        : path.startsWith("/guest")
          ? "guest_auth_token"
          : null;
    token = (preferred ? jar.get(preferred)?.value : undefined) ?? ALL_COOKIE_NAMES.map((n) => jar.get(n)?.value).find(Boolean);
  }
  if (!token) return null;

  const claims: AuthClaims | null = await verifyAuthToken(token);
  if (!claims) return null;

  const user = await prisma.user.findUnique({ where: { id: BigInt(claims.userId) } });
  if (!user || user.isBanned) return null;

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    accountType: user.accountType,
    isBanned: user.isBanned,
    preferredLanguage: user.preferredLanguage,
  };
}

export async function requireUser(req: NextRequest): Promise<CurrentUser> {
  const user = await getCurrentUser(req);
  if (!user) throw new AuthenticationRequiredException();
  if (user.isBanned) throw new AccountBannedException("ဤအကောင့်ကို ပိတ်ပင်ထားပါသည်။");
  return user;
}

export async function requireRole(req: NextRequest, roles: CurrentUser["role"][]): Promise<CurrentUser> {
  const user = await requireUser(req);
  if (!roles.includes(user.role)) throw new UnauthorizedActionException("ဤလုပ်ဆောင်ချက်ကို ဆောင်ရွက်ရန် ခွင့်ပြုချက် မရှိပါ။");
  return user;
}

export async function requireAccountType(req: NextRequest, types: CurrentUser["accountType"][]): Promise<CurrentUser> {
  const user = await requireUser(req);
  if (!types.includes(user.accountType)) throw new UnauthorizedActionException("ဤလုပ်ဆောင်ချက်ကို ဆောင်ရွက်ရန် ခွင့်ပြုချက် မရှိပါ။");
  return user;
}

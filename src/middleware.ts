import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose/jwt/verify";

// Page-route protection (SecurityConfig.java lines 232-234):
// /admin/** requires ROLE_ADMIN, /farmer/** requires ROLE_FARMER,
// /guest/** requires ROLE_GUEST. Bans/role changes are enforced after this by
// src/server/auth/session.ts re-resolving the user from the DB on every request.
// /api/** is NOT authorized here: cookies are never trusted for API routes;
// each Route Handler calls requireUser/requireRole with Authorization: Bearer.

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? "dev-secret-change-me-32-bytes-minimum-value",
);

const AREA_COOKIES = {
  admin: "admin_auth_token",
  farmer: "farmer_auth_token",
  guest: "guest_auth_token",
} as const;

type Area = keyof typeof AREA_COOKIES;

async function cookieHasRole(token: string | undefined, area: Area): Promise<boolean> {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    if (area === "admin") return payload.role === "ADMIN";
    if (area === "farmer") return payload.accountType === "FARMER";
    return payload.accountType === "GUEST";
  } catch {
    return false;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const area = pathname.startsWith("/admin")
    ? "admin"
    : pathname.startsWith("/farmer")
      ? "farmer"
      : pathname.startsWith("/guest")
        ? "guest"
        : null;

  if (!area) return NextResponse.next();
  if (area === "admin" && pathname === "/admin/login") return NextResponse.next();

  const token = req.cookies.get(AREA_COOKIES[area])?.value;
  if (!(await cookieHasRole(token, area))) {
    const login = new URL("/login", req.url);
    login.searchParams.set("area", area);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/farmer/:path*", "/guest/:path*"],
};

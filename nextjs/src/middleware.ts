import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const admin = req.cookies.get("admin_auth_token")?.value;
  const farmer = req.cookies.get("farmer_auth_token")?.value;
  const guest = req.cookies.get("guest_auth_token")?.value;

  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    if (!admin) return NextResponse.redirect(new URL("/login", req.url));
  }
  if (pathname.startsWith("/farmer")) {
    if (!farmer && !admin) return NextResponse.redirect(new URL("/login", req.url));
  }
  if (pathname.startsWith("/guest")) {
    if (!guest && !admin) return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/farmer/:path*", "/guest/:path*"] };

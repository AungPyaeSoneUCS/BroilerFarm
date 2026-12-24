import { NextRequest, NextResponse } from "next/server";
import { ALL_COOKIE_NAMES, cookieNameForArea } from "@/server/auth/jwt";

// Mirrors AuthController.logout: ?area=admin|farmer|guest clears one cookie,
// otherwise clears all three.
export async function POST(req: NextRequest) {
  const targeted = cookieNameForArea(req.nextUrl.searchParams.get("area"));
  const names = targeted ? [targeted] : ALL_COOKIE_NAMES;
  const res = new NextResponse(null, { status: 204 });
  for (const name of names) {
    res.cookies.set(name, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: req.nextUrl.protocol === "https:",
      path: "/",
      maxAge: 0,
    });
  }
  return res;
}

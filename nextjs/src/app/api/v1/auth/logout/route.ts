import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const area = req.nextUrl.searchParams.get("area");
  const names = area === "admin" ? ["admin_auth_token"] : area === "farmer" ? ["farmer_auth_token"] : area === "guest" ? ["guest_auth_token"] : ["admin_auth_token","farmer_auth_token","guest_auth_token"];
  const res = new NextResponse(null, { status: 204 });
  for (const name of names) res.cookies.set(name, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  return res;
}

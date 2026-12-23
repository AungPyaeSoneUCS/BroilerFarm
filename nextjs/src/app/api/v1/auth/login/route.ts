import { NextRequest } from "next/server";
import { loginSchema } from "@/lib/env";
import { ok, withApi } from "@/lib/http/errors";
import { authCookieNameFor, loginUser } from "@/server/services/auth.service";

export async function POST(req: NextRequest) {
  return withApi(async () => {
    const body = loginSchema.parse(await req.json());
    const result = await loginUser(body);
    const res = ok(result);
    res.cookies.set(authCookieNameFor(result), result.accessToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: req.nextUrl.protocol === "https:",
      path: "/",
      maxAge: result.expiresInSeconds,
    });
    return res;
  });
}

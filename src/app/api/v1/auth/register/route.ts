import { NextRequest } from "next/server";
import { loginSchema, registerSchema } from "@/lib/env";
import { ok, withApi } from "@/lib/http/errors";
import { authCookieNameFor, registerUser } from "@/server/services/auth.service";

// Mirrors AuthController.register: validates body, creates FREE user,
// returns AuthResponse JSON and sets per-area HttpOnly auth cookie.
export async function POST(req: NextRequest) {
  return withApi(async () => {
    const body = registerSchema.parse(await req.json());
    const result = await registerUser(body);
    const res = ok(result, 201);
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

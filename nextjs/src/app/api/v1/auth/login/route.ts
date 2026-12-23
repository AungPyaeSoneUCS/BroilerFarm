import { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/http";
import { loginSchema } from "@/lib/env";
import { loginUser } from "@/server/services/auth.service";

export async function POST(req: NextRequest) {
  try {
    const body = loginSchema.parse(await req.json());
    const result = await loginUser(body);
    const res = ok(result);
    res.cookies.set(result.cookieName, result.accessToken, { httpOnly: true, sameSite: "lax", path: "/", maxAge: result.expiresInSeconds, secure: process.env.NODE_ENV === "production" });
    return res;
  } catch (e: any) {
    if (e?.name === "ZodError") return apiError(400, e.errors?.[0]?.message ?? "Invalid input.");
    return apiError(e?.status ?? 500, e?.message ?? "Internal server error.");
  }
}

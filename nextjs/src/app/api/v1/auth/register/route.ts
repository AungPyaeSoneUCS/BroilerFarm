import { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/http";
import { registerSchema } from "@/lib/env";
import { registerUser } from "@/server/services/auth.service";

export async function POST(req: NextRequest) {
  try {
    const body = registerSchema.parse(await req.json());
    const result = await registerUser(body);
    const res = ok(result, 201);
    res.cookies.set(result.cookieName, result.accessToken, { httpOnly: true, sameSite: "lax", path: "/", maxAge: result.expiresInSeconds, secure: process.env.NODE_ENV === "production" });
    return res;
  } catch (e: any) {
    if (e?.name === "ZodError") return apiError(400, e.errors?.[0]?.message ?? "Invalid input.");
    return apiError(e?.status ?? 500, e?.message ?? "Internal server error.");
  }
}

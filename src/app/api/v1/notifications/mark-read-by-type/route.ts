import { NextRequest } from "next/server";
import { prisma } from "@/server/db/prisma";
import { withApi } from "@/lib/http/errors";
import { requireUser } from "@/server/auth/session";
import { noContent, readBody } from "@/server/api/http";

export async function POST(req: NextRequest) {
  return withApi(async () => {
    const user = await requireUser(req);
    const body = await readBody(req).catch(() => ({} as Record<string, unknown>));
    const qTypes = (req.nextUrl.searchParams.get("types") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    const bodyTypes = Array.isArray(body.types) ? (body.types as string[]) : [];
    const types = [...new Set([...qTypes, ...bodyTypes])];
    await prisma.notification.updateMany({
      where: { recipientId: user.id, isRead: false, ...(types.length ? { type: { in: types as any } } : {}) },
      data: { isRead: true },
    });
    return noContent();
  });
}

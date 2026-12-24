import { NextRequest } from "next/server";
import { prisma } from "@/server/db/prisma";
import { withApi } from "@/lib/http/errors";
import { requireUser } from "@/server/auth/session";
import { json } from "@/server/api/http";

export async function GET(req: NextRequest) {
  return withApi(async () => {
    const user = await requireUser(req);
    const types = (req.nextUrl.searchParams.get("types") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    const count = await prisma.notification.count({
      where: { recipientId: user.id, isRead: false, ...(types.length ? { type: { in: types as any } } : {}) },
    });
    return json({ count });
  });
}

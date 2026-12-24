import { NextRequest } from "next/server";
import { prisma } from "@/server/db/prisma";
import { withApi } from "@/lib/http/errors";
import { requireUser } from "@/server/auth/session";
import { json, parseId } from "@/server/api/http";
import { notificationResponse } from "@/server/api/dto";

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  return withApi(async () => {
    const user = await requireUser(req);
    const { id } = await ctx.params;
    const nid = parseId(id, "notificationId");
    const row = await prisma.notification.findFirst({ where: { id: nid, recipientId: user.id } });
    if (!row) return json({ timestamp: new Date().toISOString(), status: 404, error: "Not Found", message: "Notification မတွေ့ပါ။" }, 404);
    const updated = await prisma.notification.update({ where: { id: nid }, data: { isRead: true } });
    return json(notificationResponse(updated as any));
  });
}

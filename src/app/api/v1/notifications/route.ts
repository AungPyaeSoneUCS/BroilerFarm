import { NextRequest } from "next/server";
import { prisma } from "@/server/db/prisma";
import { withApi } from "@/lib/http/errors";
import { requireUser } from "@/server/auth/session";
import { json, pageParams } from "@/server/api/http";
import { notificationResponse } from "@/server/api/dto";

export async function GET(req: NextRequest) {
  return withApi(async () => {
    const user = await requireUser(req);
    const { number, size } = pageParams(req.nextUrl);
    const where = { recipientId: user.id };
    const [rows, total] = await Promise.all([
      prisma.notification.findMany({ where, orderBy: { createdAt: "desc" }, skip: number * size, take: size }),
      prisma.notification.count({ where }),
    ]);
    const totalPages = Math.max(1, Math.ceil(total / size));
    return json({
      content: rows.map(notificationResponse),
      pageable: { pageNumber: number, pageSize: size, sort: { sorted: true, unsorted: false, empty: false }, offset: number * size, paged: true, unpaged: false },
      totalPages, totalElements: total, last: number >= totalPages - 1, size, number,
      sort: { sorted: true, unsorted: false, empty: false },
      first: number === 0, numberOfElements: rows.length, empty: rows.length === 0,
    });
  });
}

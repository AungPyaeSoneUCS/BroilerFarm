import { NextRequest } from "next/server";
import { prisma } from "@/server/db/prisma";
import { withApi } from "@/lib/http/errors";
import { requireUser } from "@/server/auth/session";
import { json, readBody, strOr } from "@/server/api/http";
import { feedbackTicketResponse } from "@/server/api/dto";

export async function GET(req: NextRequest) {
  return withApi(async () => {
    const user = await requireUser(req);
    const rows = await prisma.feedbackTicket.findMany({
      where: { submittedById: user.id },
      include: { submittedBy: true },
      orderBy: { createdDate: "desc" },
    });
    return json(rows.map(feedbackTicketResponse));
  });
}

export async function POST(req: NextRequest) {
  return withApi(async () => {
    const user = await requireUser(req);
    const body = await readBody(req);
    const content = strOr(body.content);
    if (!content) return json({ timestamp: new Date().toISOString(), status: 400, error: "Bad Request", message: "အကြောင်းအရာ ထည့်သွင်းပါ။" }, 400);
    const row = await prisma.feedbackTicket.create({
      data: { content, status: "PENDING", submittedById: user.id },
      include: { submittedBy: true },
    });
    return json(feedbackTicketResponse(row), 201);
  });
}

import { NextRequest } from "next/server";
import { prisma } from "@/server/db/prisma";
import { withApi, ok } from "@/lib/http/errors";
import { requireUser } from "@/server/auth/session";
import { json, readBody, strOr } from "@/server/api/http";
import { profileResponse } from "@/server/api/dto";

export async function GET(req: NextRequest) {
  return withApi(async () => {
    const user = await requireUser(req);
    const row = await prisma.user.findUnique({ where: { id: user.id } });
    return json(profileResponse(row as any));
  });
}

export async function PUT(req: NextRequest) {
  return withApi(async () => {
    const user = await requireUser(req);
    const body = await readBody(req);
    const fullName = strOr(body.fullName);
    const phoneNumber = strOr(body.phoneNumber);
    const location = body.location == null ? null : strOr(body.location);
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(fullName ? { fullName } : {}),
        ...(phoneNumber ? { phoneNumber } : {}),
        ...(location !== undefined ? { location } : {}),
      },
    });
    return json(profileResponse(updated as any));
  });
}

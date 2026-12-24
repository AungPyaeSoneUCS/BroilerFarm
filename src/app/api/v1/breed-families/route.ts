import { NextRequest } from "next/server";
import { prisma } from "@/server/db/prisma";
import { withApi } from "@/lib/http/errors";
import { json } from "@/server/api/http";
import { breedFamilyResponse } from "@/server/api/dto";

export async function GET(_req: NextRequest) {
  return withApi(async () => {
    const rows = await prisma.breedFamily.findMany({
      include: { _count: { select: { breeds: true } } },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    });
    return json(rows.map(breedFamilyResponse));
  });
}

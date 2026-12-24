import { NextRequest } from "next/server";
import { prisma } from "@/server/db/prisma";
import { withApi } from "@/lib/http/errors";
import { json } from "@/server/api/http";
import { breedResponse } from "@/server/api/dto";

export async function GET(_req: NextRequest) {
  return withApi(async () => {
    const rows = await prisma.breed.findMany({
      include: { family: true },
      orderBy: [{ createdDate: "desc" }],
    });
    return json(rows.map(breedResponse));
  });
}

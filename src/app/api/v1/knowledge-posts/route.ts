import { NextRequest } from "next/server";
import { prisma } from "@/server/db/prisma";
import { withApi } from "@/lib/http/errors";
import { json } from "@/server/api/http";
import { knowledgePostResponse } from "@/server/api/dto";

export async function GET(_req: NextRequest) {
  return withApi(async () => {
    const rows = await prisma.knowledgePost.findMany({
      where: { status: "PUBLISHED" },
      include: {
        category: true,
        knowledgePostImages: { orderBy: { id: "asc" }, take: 1 },
        knowledgePostDocuments: { orderBy: { id: "asc" }, take: 1 },
      },
      orderBy: { createdDate: "desc" },
    });
    return json(rows.map(knowledgePostResponse));
  });
}

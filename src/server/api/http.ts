import { NextResponse } from "next/server";
import { AppError, apiError } from "@/lib/http/errors";

/** Jackson-serializable conversion of Prisma values (BigInt -> JSON number, Decimal -> number). */
export function serialize(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "bigint") return Number(value);
  if (value instanceof Date) return value.toISOString().replace(/\.\d{3}Z$/, "");
  if (typeof value === "object") {
    const v = value as { toString?: () => string; constructor?: { name?: string } };
    if (v.constructor?.name === "Decimal" && typeof v.toString === "function") return Number(v.toString());
    if (Array.isArray(value)) return value.map(serialize);
    const out: Record<string, unknown> = {};
    for (const [k, item] of Object.entries(value as Record<string, unknown>)) {
      if (item !== undefined) out[k] = serialize(item);
    }
    return out;
  }
  return value;
}

export function json<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(serialize(data), { status });
}

export function noContent(): NextResponse {
  return new NextResponse(null, { status: 204 });
}

/** Spring Data Page<T> serialization shape. */
export function pageOf<T>(content: T[], total: number, number: number, size: number) {
  const totalPages = Math.max(1, Math.ceil(total / size));
  return {
    content,
    pageable: {
      pageNumber: number,
      pageSize: size,
      sort: { sorted: false, unsorted: true, empty: true },
      offset: number * size,
      paged: true,
      unpaged: false,
    },
    totalPages,
    totalElements: total,
    last: number >= totalPages - 1,
    size,
    number,
    sort: { sorted: false, unsorted: true, empty: true },
    first: number === 0,
    numberOfElements: content.length,
    empty: content.length === 0,
  };
}

export function parseId(raw: string, label = "ID"): bigint {
  const normalized = String(raw).replace(/[၀-၉]/g, (d) => String(d.charCodeAt(0) - 0x1040)).trim();
  if (!/^\d+$/.test(normalized)) throw new AppError(400, `${label} မမှန်ကန်ပါ။`);
  return BigInt(normalized);
}

export function intOr(raw: unknown, fallback = 0): number {
  if (raw === null || raw === undefined || raw === "") return fallback;
  const normalized = String(raw).replace(/[၀-၉]/g, (d) => String(d.charCodeAt(0) - 0x1040)).replace(/,/g, "").trim();
  const n = Number(normalized);
  return Number.isFinite(n) ? n : fallback;
}

export function numOr(raw: unknown, fallback = 0): number {
  if (raw === null || raw === undefined || raw === "") return fallback;
  const normalized = String(raw).replace(/[၀-၉]/g, (d) => String(d.charCodeAt(0) - 0x1040)).replace(/,/g, "").trim();
  const n = Number(normalized);
  return Number.isFinite(n) ? n : fallback;
}

export function strOr(raw: unknown, fallback = ""): string {
  return raw == null ? fallback : String(raw).trim();
}

export function pageParams(url: URL): { number: number; size: number } {
  const number = Math.max(0, intOr(url.searchParams.get("page"), 0));
  const size = Math.min(100, Math.max(1, intOr(url.searchParams.get("size"), 20)));
  return { number, size };
}

export async function readBody(req: Request): Promise<Record<string, unknown>> {
  const ct = req.headers.get("content-type") ?? "";
  if (ct.includes("multipart/form-data") || ct.includes("application/x-www-form-urlencoded")) {
    const fd = await req.formData();
    const out: Record<string, unknown> = {};
    fd.forEach((v, k) => { out[k] = typeof v === "string" ? v : v; });
    return out;
  }
  const text = await req.text();
  if (!text.trim()) return {};
  return JSON.parse(text) as Record<string, unknown>;
}

export { apiError };

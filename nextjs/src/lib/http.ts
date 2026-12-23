import { NextResponse } from "next/server";

export type ApiErrorBody = { timestamp: string; status: number; error: string; message: string };

export function apiError(status: number, message: string, error?: string) {
  const body: ApiErrorBody = {
    timestamp: new Date().toISOString(),
    status,
    error: error ?? (status === 400 ? "Bad Request" : status === 401 ? "Unauthorized" : status === 403 ? "Forbidden" : status === 404 ? "Not Found" : status === 409 ? "Conflict" : "Internal Server Error"),
    message,
  };
  return NextResponse.json(body, { status });
}

export function ok<T>(data: T, status = 200) { return NextResponse.json(data, { status }); }

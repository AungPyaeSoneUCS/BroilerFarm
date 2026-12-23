import { NextResponse } from "next/server";
import { ZodError } from "zod";

// GlobalExceptionHandler parity: { timestamp, status, error, message }.
export type ApiError = { timestamp: string; status: number; error: string; message: string };

const REASONS: Record<number, string> = {
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  409: "Conflict",
  422: "Unprocessable Content",
  500: "Internal Server Error",
};

export class AppError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = new.target.name;
  }
}
export class ResourceNotFoundException extends AppError { constructor(m: string) { super(404, m); } }
export class ProfaneContentException extends AppError { constructor(m: string) { super(400, m); } }
export class MissingSystemConfigurationException extends AppError { constructor(m: string) { super(422, m); } }
export class UnauthorizedActionException extends AppError { constructor(m: string) { super(403, m); } }
export class AccountBannedException extends AppError { constructor(m: string) { super(403, m); } }
export class InvalidCredentialsException extends AppError { constructor(m: string) { super(401, m); } }
export class AuthenticationRequiredException extends AppError { constructor(m = "အကောင့်ဝင်ရန် လိုအပ်ပါသည်။") { super(401, m); } }
export class DuplicateResourceException extends AppError { constructor(m: string) { super(409, m); } }
export class ResourceInUseException extends AppError { constructor(m: string) { super(409, m); } }
export class InvalidBatchStateException extends AppError { constructor(m: string) { super(409, m); } }
export class InvalidPaymentStateException extends AppError { constructor(m: string) { super(409, m); } }
export class InvalidAlarmStateException extends AppError { constructor(m: string) { super(409, m); } }
export class BanRequiresWarningException extends AppError { constructor(m: string) { super(409, m); } }
export class AppealAlreadyResolvedException extends AppError { constructor(m: string) { super(409, m); } }
export class ExpiredLicenseException extends AppError { constructor(m: string) { super(403, m); } }

export function apiError(status: number, message: string): NextResponse<ApiError> {
  return NextResponse.json<ApiError>(
    { timestamp: new Date().toISOString(), status, error: REASONS[status] ?? "Error", message },
    { status },
  );
}

export function ok<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, { status });
}

export function toNextResponse(err: unknown): NextResponse<ApiError> {
  if (err instanceof AppError) return apiError(err.status, err.message);
  if (err instanceof ZodError) {
    const message = err.errors.map((e) => e.message).filter(Boolean).join(" ");
    return apiError(400, message || "ထည့်သွင်းထားသော အချက်အလက်များ မမှန်ကန်ပါ။");
  }
  if (err instanceof SyntaxError) return apiError(400, "JSON တောင်းဆိုမှု ပုံစံ မမှန်ကန်ပါ။");
  if (err instanceof Error && (err.message.includes("Foreign key constraint") || err.message.includes("Duplicate entry"))) {
    return apiError(409, "ဤအချက်အလက်ကို ဖျက်၍ သို့မဟုတ် ပြောင်းလဲ၍ မရပါ။ အခြားမှတ်တမ်းများနှင့် ချိတ်ဆက်နေပါသည်။");
  }
  console.error("[api]", err);
  return apiError(500, "စနစ်အတွင်း အမှားဖြစ်ပေါ်နေပါသည်။");
}

// try/catch wrapper for every Route Handler.
export async function withApi(fn: () => Promise<NextResponse>): Promise<NextResponse> {
  try {
    return await fn();
  } catch (err) {
    return toNextResponse(err);
  }
}

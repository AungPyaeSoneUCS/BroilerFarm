import { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/http/errors";

// Fallback for platform cron (GitHub Actions / external scheduler) when the
// long-lived worker is unavailable. Secured with CRON_SECRET.
const ALLOWED = new Set(["daily-rollover", "medicine-alarm", "premium-expiry"]);

export async function POST(req: NextRequest, context: { params: Promise<{ job: string }> }) {
  const { job } = await context.params;
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("x-cron-secret") !== secret) return apiError(401, "ခွင့်ပြုချက် မရှိပါ။");
  if (!ALLOWED.has(job)) return apiError(404, "Cron job မတွေ့ပါ။");
  // TODO(slices 5/8): call the same idempotent job functions used by scripts/worker.ts.
  return ok({ job, ranAt: new Date().toISOString(), status: "noop" });
}

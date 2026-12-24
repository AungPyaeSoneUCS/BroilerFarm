import { NextRequest, NextResponse } from "next/server";

/**
 * Compatibility fallback for legacy /api/v1/* endpoints not yet ported.
 * Returns JSON shapes the old front-end can tolerate during incremental porting.
 */
async function handler(req: NextRequest) {
  const path = req.nextUrl.pathname;

  if (req.method === "GET") {
    if (path.endsWith("/unread-count") || path.includes("unread-count-by-type")) {
      return NextResponse.json({ count: 0 });
    }
    if (path.endsWith("/pending-count")) {
      return NextResponse.json({ pendingCount: 0 });
    }
    if (path.endsWith("/badge")) {
      return NextResponse.json({ unseenCount: 0, pendingCount: 0, unreadCount: 0 });
    }
    if (path.endsWith("/notification-status")) {
      return NextResponse.json({ hasNotification: false });
    }
    // Safe default for list-style endpoints.
    return NextResponse.json([]);
  }

  if (req.method === "POST" && (path.endsWith("/mark-seen") || path.endsWith("/mark-read-by-type"))) {
    return new NextResponse(null, { status: 204 });
  }

  const message = `ဤ API ကို Next.js တွင် မပြောင်းလဲရသေးပါ။ (${req.method} ${path})`;
  return NextResponse.json(
    { timestamp: new Date().toISOString(), status: 501, error: "Not Implemented", message },
    { status: 501 },
  );
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;

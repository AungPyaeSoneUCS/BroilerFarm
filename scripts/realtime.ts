/**
 * Dedicated long-lived Node realtime server replacing Spring STOMP (/ws)
 * for ChatWebSocketController and GroupChatWebSocketController.
 *
 * Install realtime transport before enabling: npm i socket.io
 * Run alongside web + worker: npm run realtime
 *
 * Auth parity: verify the same JWT (jose) on handshake, then enforce
 * per-message ownership/membership rules from src/server/services/chat.
 * Client event/payload shapes must match the Java STOMP DTOs.
 */
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { verifyAuthToken } from "../src/server/auth/jwt";

const PORT = Number(process.env.REALTIME_PORT ?? 8084);

type Handshake = { auth?: { token?: unknown }; headers: Record<string, string | string[] | undefined> };
type ClientSocket = {
  data: Record<string, unknown>;
  handshake: Handshake;
  join: (room: string) => void;
  on: (event: string, cb: () => void) => void;
};
type ServerLike = {
  use: (middleware: (socket: ClientSocket, next: (err?: Error) => void) => void) => void;
  on: (event: string, cb: (socket: ClientSocket) => void) => void;
};

async function main() {
  try {
    // Loaded lazily so builds/workers work without the optional realtime dependency.
    const require = createRequire(import.meta.url);
    const { Server } = require("socket.io") as {
      Server: new (httpServer: ReturnType<typeof createServer>, opts: unknown) => ServerLike;
    };
    const httpServer = createServer((_req, res) => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok", service: "realtime" }));
    });
    const io = new Server(httpServer, {
      cors: { origin: process.env.APP_URL ?? "http://localhost:8083" },
    });

    io.use((socket, next) => {
      void (async () => {
        const rawToken = socket.handshake.auth?.token ?? socket.handshake.headers.authorization;
        const token = typeof rawToken === "string" ? rawToken.replace(/^Bearer\s+/i, "") : undefined;
        const claims = token ? await verifyAuthToken(token) : null;
        if (!claims) return next(new Error("Unauthorized"));
        socket.data.userId = claims.userId;
        socket.data.role = claims.role;
        socket.data.accountType = claims.accountType;
        next();
      })();
    });

    io.on("connection", (socket) => {
      socket.join(`user:${String(socket.data.userId)}`);
      // TODO(slice 10): chat.message / group.message handlers + profanity filter + DB persistence.
      socket.on("disconnect", () => {});
    });

    httpServer.listen(PORT, () => console.log(`[realtime] listening on :${PORT}`));
  } catch {
    console.warn("[realtime] socket.io not installed; run `npm i socket.io` to enable chat transport.");
  }
}

void main();

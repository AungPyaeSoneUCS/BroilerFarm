/**
 * Long-lived Node worker replacing Spring @Scheduled + DailyRolloverWatchdog
 * + StartupCatchUpRunner. Do NOT run this inside Next.js route handlers.
 *
 * Run alongside the web server: npm run worker
 * Jobs must stay idempotent and use a shared clock helper (now()) so that
 * date-jump/catch-up behavior matches the Java watchdog.
 */
import { prisma } from "../src/server/db/prisma";

const TICK_MS = Number(process.env.WORKER_TICK_MS ?? 60_000);

export type Job = { name: string; run: (now: Date) => Promise<void> };

// Ported job bodies will be imported from src/server/jobs/* by slice.
const jobs: Job[] = [
  {
    name: "daily-rollover",
    async run(now) {
      // TODO(slice 5): generate medication tasks / daily-rollover catch-up idempotently.
      void now;
      void prisma;
    },
  },
  {
    name: "medicine-alarm",
    async run(now) {
      // TODO(slice 5): MedicineAlarmJob parity + notification/push dispatch.
      void now;
    },
  },
  {
    name: "premium-expiry",
    async run(now) {
      // TODO(slice 8): PremiumExpiryCronJob parity.
      void now;
    },
  },
];

async function runJob(job: Job, now: Date) {
  try {
    await job.run(now);
  } catch (err) {
    console.error(`[worker] ${job.name} failed`, err);
  }
}

async function main() {
  console.log(`[worker] starting (tick=${TICK_MS}ms)`);
  // Startup catch-up: unlike @Scheduled's monotonic countdown, checking the
  // date on each tick detects wall-clock jumps while the process stays up.
  let lastDay = "";
  const loop = async () => {
    const now = new Date();
    const day = now.toISOString().slice(0, 10);
    const isNewDay = day !== lastDay;
    for (const job of jobs) {
      if (isNewDay || job.name !== "daily-rollover") {
        await runJob(job, now);
      }
    }
    lastDay = day;
  };
  await loop();
  const timer = setInterval(() => void loop(), TICK_MS);
  const shutdown = () => {
    clearInterval(timer);
    void prisma.$disconnect().finally(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

void main();

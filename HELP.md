<div align="center">

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:30343b,50:4b5563,100:111827&height=140&section=header&text=HELP&fontSize=46&fontColor=ffffff&desc=Quick%20Help%20for%20the%20Next.js%20Root%20App&descAlignY=74&descSize=15" width="100%" alt="Help" />

<p>
  <a href="./README.md"><img src="https://img.shields.io/badge/🏠_Home-134e2a?style=for-the-badge" alt="Home" /></a>
  <a href="./Run%20With%20Next%20JS.md"><img src="https://img.shields.io/badge/🚀_Run_Next.js-1f7a45?style=for-the-badge" alt="Run" /></a>
  <a href="./Database.md"><img src="https://img.shields.io/badge/🗄️_Database-0b5c8a?style=for-the-badge" alt="Database" /></a>
  <a href="./ABOUT_PROJECT.md"><img src="https://img.shields.io/badge/📘_About-8a5a1f?style=for-the-badge" alt="About" /></a>
</p>

</div>

> **Docs navbar:** [Home](./README.md) · [Run With Next.js](./Run%20With%20Next%20JS.md) · [Database](./Database.md) · [About Project](./ABOUT_PROJECT.md) · [Migration Plan](./change.md) · [How To Run (legacy)](./How%20To%20Run.md)

# Help

## Active project

This repository's active app is the **root Next.js** app (Next.js 15 + TypeScript + Prisma + MySQL), with the legacy UI design preserved.

## Quick commands

```powershell
npm install
Copy-Item .env.example .env
npx prisma generate
npm run dev         # web on :8083
npm run worker      # optional cron/watchdog
npm run realtime    # optional realtime :8084
```

## Build/check

```powershell
npm run typecheck
npm run build
```

## Common issues

- **DB connection error**: verify MySQL is running and `.env` `DATABASE_URL` points to `boiler_db` (correct port/user/password).
- **Prisma errors**: run `npx prisma validate` and `npx prisma generate`.
- **Some actions return 501 / empty data**: not all legacy `/api/v1/*` business endpoints are ported yet; the UI is ported and uses compatibility fallbacks.
- **Need schema details**: see [Database.md](./Database.md).

## Official references

- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [MySQL 8.0 Reference Manual](https://dev.mysql.com/doc/refman/8.0/en/)

## Legacy Java reference

Original Spring Boot files may exist locally in `legacy-java/` (ignored). Legacy run notes: [How To Run.md](./How%20To%20Run.md).

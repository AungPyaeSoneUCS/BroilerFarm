<div align="center">

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:5c2a0b,50:b45a2a,100:e07a2f&height=150&section=header&text=How%20To%20Run&fontSize=46&fontColor=ffffff&desc=Active%3A%20Next.js%20Root%20App%20%E2%80%A2%20Legacy%20Java%20kept%20as%20reference&descAlignY=74&descSize=15" width="100%" alt="How to run" />

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=18&duration=2600&pause=900&color=E07A2F&center=true&vCenter=true&width=860&lines=Use+the+root+Next.js+app+for+v1.2;Legacy+Spring+Boot+docs+kept+for+reference;npm+install+%E2%86%92+prisma+generate+%E2%86%92+npm+run+dev" alt="typing" />

<p>
  <a href="./README.md"><img src="https://img.shields.io/badge/🏠_Home-134e2a?style=for-the-badge" alt="Home" /></a>
  <a href="./Run%20With%20Next%20JS.md"><img src="https://img.shields.io/badge/🚀_Run_Next.js-1f7a45?style=for-the-badge" alt="Run" /></a>
  <a href="./Database.md"><img src="https://img.shields.io/badge/🗄️_Database-0b5c8a?style=for-the-badge" alt="Database" /></a>
  <a href="./HELP.md"><img src="https://img.shields.io/badge/🆘_HELP-444444?style=for-the-badge" alt="Help" /></a>
</p>

</div>

> **Docs navbar:** [Home](./README.md) · [Run With Next.js](./Run%20With%20Next%20JS.md) · [Database](./Database.md) · [About Project](./ABOUT_PROJECT.md) · [Migration Plan](./change.md) · [How To Run (legacy)](./How%20To%20Run.md)

## ✅ Active (recommended): Next.js root app

The active application is now the **root Next.js app**.

### Quick run
```powershell
npm install
Copy-Item .env.example .env
# edit .env -> DATABASE_URL / JWT_SECRET
npx prisma generate
npm run dev
```

Open `http://localhost:8083`.

### Build
```powershell
npm run typecheck
npm run build
npm run start
```

For full setup/troubleshooting, use **[Run With Next JS.md](./Run%20With%20Next%20JS.md)**.

---

## 🕰️ Legacy reference (Spring Boot / Java)

The original Spring Boot source was moved out of the active root app and kept locally as `legacy-java/` (ignored). It is **not** the active runtime.

If you need to run the legacy Java version, use the code from your legacy backup/branch and the original Maven/Spring Boot workflow:

```powershell
# example (legacy project root)
.\mvnw.cmd spring-boot:run
```

Legacy stack reference:
- Java 21 + Spring Boot 4.1.0
- Maven (`mvnw` / `mvnw.cmd`)
- MySQL `boiler_db`
- JSP/Thymeleaf/static assets (now ported into Next.js root `public/` and `src/app/`)

## Related docs

- [README.md](./README.md) — project overview + modern structure
- [Run With Next JS.md](./Run%20With%20Next%20JS.md) — full Next.js run guide
- [Database.md](./Database.md) — schema + ER diagram
- [ABOUT_PROJECT.md](./ABOUT_PROJECT.md) — features/roles/architecture
- [change.md](./change.md) — migration record

<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=rect&color=0:5c2a0b,100:e07a2f&height=40&section=footer" width="100%" alt="footer" />
</div>

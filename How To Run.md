<div align="center">

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:5c2a0b,100:e07a2f&height=140&section=header&text=How%20To%20Run&fontSize=44&fontColor=ffffff&desc=Legacy%20Java%20v1.0%20Backup%20%E2%80%A2%20Spring%20Boot&descAlignY=72&descSize=16" width="100%" alt="How to run" />

</div>

> **Docs:** [README](./README.md) · [Run With Next.js](./Run%20With%20Next%20JS.md) · [Database](./Database.md) · [About Project](./ABOUT_PROJECT.md) · [Migration Plan](./change.md) · [How To Run (legacy)](./How%20To%20Run.md)

# How To Run

> **v1.1 (Next.js) is the active version.** For the recommended Next.js run guide, see **[Run With Next JS.md](./Run%20With%20Next%20JS.md)**.  
> Also see: [Database.md](./Database.md) · [ABOUT_PROJECT.md](./ABOUT_PROJECT.md) · [change.md](./change.md) · [README.md](./README.md)

## Next.js v1.1 (Active, recommended)

See the full guide: **[Run With Next JS.md](./Run%20With%20Next%20JS.md)** (also [
extjs/README.md](./nextjs/README.md)).

`powershell
cd nextjs
npm install
Copy-Item .env.example .env
npx prisma validate
npx prisma generate
npm run dev        # web :8083
npm run worker     # cron/watchdog sidecar
npm run realtime   # chat :8084 (npm i socket.io)
`

- Open: http://localhost:8083
- DB: MySQL 8.0.46 oiler_db (see [Database.md](./Database.md))

---

## Legacy Java v1.0 (Backup reference)

This guide is for running the original Spring Boot backup project on a local machine.

## 1. Requirements

Install these first:

- Java 21 (JDK 21)
- MySQL 8.0+ (or MariaDB compatible)
- Maven (optional, because project already includes Maven Wrapper mvnw.cmd)

## 2. Database Setup

1. Start MySQL service.
2. Create database:

`sql
CREATE DATABASE boiler_db;
`

3. (Optional) Import sample/full dump:

`ash
mysql -u root -p boiler_db < boiler_db_full.sql
`

## 3. Configure Application

Main config file:

- src/main/resources/application.properties

Default important values:

- App URL: http://localhost:8083
- DB URL: jdbc:mysql://localhost:3305/boiler_db?createDatabaseIfNotExist=true
- DB username: oot
- DB password: oot

If your MySQL uses different port/user/password, update these values.

## 4. Run The Project

Open terminal in project root:

`powershell
cd C:\Users\ASUS\Desktop\Nan\broiler-farming-system
`

### Option A (Recommended): Maven Wrapper

`powershell
.\mvnw.cmd spring-boot:run
`

### Option B: Build JAR then run

`powershell
.\mvnw.cmd clean package -DskipTests
java -jar target\broiler-farming-system-0.0.1-SNAPSHOT.war
`

## 5. Open In Browser

- Home: http://localhost:8083/
- Login: http://localhost:8083/login
- Register: http://localhost:8083/register

## 6. Stop The Project

In the running terminal, press:

- Ctrl + C

## 7. Common Problems

### Port already in use (8083)

- Change server.port in pplication.properties (example: 8084)
- Run again

### Cannot connect to DB

- Check MySQL service is running
- Check DB name, port, username, password in pplication.properties

### Java version error

- Make sure Java 21 is installed and active:

`powershell
java -version
`

<div align="center">
<img src="https://capsule-render.vercel.app/api?type=rect&color=0:5c2a0b,100:e07a2f&height=40&section=footer" width="100%" alt="footer" />
</div>

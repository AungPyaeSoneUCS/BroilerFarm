# How To Run (Broiler Farming System)

This guide explains how to run the current **Spring Boot** project locally on Windows.

## 1) Prerequisites

Make sure these are installed:

- **Java 21** (JDK 21)
- **MySQL 8+**
- **Git** (optional, for cloning)
- Maven is optional because the project includes the wrapper (`mvnw.cmd`)

Check versions:

```powershell
java -version
.\mvnw.cmd -v
mysql --version
```

## 2) Get the project

```powershell
git clone https://github.com/AungPyaeSoneUCS/BroilerFarm.git
cd BroilerFarm
```

If you already have the project folder, just open it in terminal.

## 3) Configure MySQL

Default app config (from `src/main/resources/application.properties`):

- URL: `jdbc:mysql://localhost:3305/boiler_db?useSSL=false&allowPublicKeyRetrieval=true`
- Username: `root`
- Password: `root`
- Port: `3305`

### Create database

```sql
CREATE DATABASE boiler_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

If your MySQL uses a different port/user/password, update `src/main/resources/application.properties` or use environment-based overrides where applicable.

## 4) Set recommended environment variables (PowerShell)

```powershell
$env:JWT_SECRET="replace-with-a-strong-secret-at-least-32-bytes"
$env:OPAQUE_ID_SECRET="replace-with-a-strong-secret"
$env:ADMIN_BOOTSTRAP_PASSWORD="ChangeMe123!"
```

Notes:
- Default JWT/opaque secrets exist for local dev, but you should override them.
- Admin bootstrap is enabled by default (`app.admin.bootstrap-enabled=true`).

## 5) Run the application

From project root:

```powershell
.\mvnw.cmd spring-boot:run
```

The app starts on:

```text
http://localhost:8083
```

## 6) Build and run JAR (optional)

```powershell
.\mvnw.cmd clean package
java -jar target\broiler-farming-system-0.0.1-SNAPSHOT.jar
```

## 7) Default access / main URLs

- Public home: `http://localhost:8083/`
- Login: `http://localhost:8083/login`
- Register: `http://localhost:8083/register`
- Admin login: `http://localhost:8083/admin/login`
- Farmer area: `http://localhost:8083/farmer/...`
- Guest area: `http://localhost:8083/guest/...`

Bootstrap admin defaults (change in real use):
- Email: `admin@gmail.com`
- Username: `admin`
- Password: value of `ADMIN_BOOTSTRAP_PASSWORD` (or default local config value)

## 8) Run tests

```powershell
.\mvnw.cmd test
```

## 9) Common issues

### MySQL connection failed
- Confirm MySQL is running.
- Confirm port is `3305` (or update config).
- Confirm DB `boiler_db` exists.
- Confirm username/password are correct.

### Port 8083 already in use
Change `server.port` in `src/main/resources/application.properties`, then restart.

### Login/auth issues after config change
- Make sure `JWT_SECRET` is stable while app is running.
- Clear browser cookies/local storage for the app and login again.

### Uploaded files not visible
- Check `app.upload.dir` (default `uploads`).
- Ensure the app has permission to read/write that folder.

## 10) Quick start (copy/paste)

```powershell
# 1. Set secrets
$env:JWT_SECRET="replace-with-a-strong-secret-at-least-32-bytes"
$env:OPAQUE_ID_SECRET="replace-with-a-strong-secret"
$env:ADMIN_BOOTSTRAP_PASSWORD="ChangeMe123!"

# 2. Run
.\mvnw.cmd spring-boot:run
```

Then open `http://localhost:8083`.

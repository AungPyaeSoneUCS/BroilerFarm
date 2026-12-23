import { z } from "zod";
import { phoneSchema } from "./phone";
import { passwordSchema } from "./password";

// application.properties -> typed env. PORT=8083 matches the Java default.
export const env = {
  PORT: Number(process.env.PORT ?? 8083),
  DATABASE_URL: process.env.DATABASE_URL ?? "",
  JWT_SECRET: process.env.JWT_SECRET ?? "dev-secret-change-me-32-bytes-minimum-value",
  JWT_EXPIRATION_MS: Number(process.env.JWT_EXPIRATION_MS ?? 604800000),
  OPAQUE_ID_SECRET: process.env.OPAQUE_ID_SECRET ?? "dev-opaque-id-secret-change-me",
  UPLOAD_DIR: process.env.UPLOAD_DIR ?? "uploads",
  APP_URL: process.env.APP_URL ?? "http://localhost:8083",
  SMS_PROVIDER: process.env.SMS_PROVIDER ?? "log",
};

// Mirror of RegisterRequest / LoginRequest DTOs (auth parity).
export const registerSchema = z.object({
  fullName: z.string().min(1, "fullName is required.").max(150, "fullName must be at most 150 characters."),
  username: z.string().min(1, "username is required.").max(50, "username must be at most 50 characters."),
  phoneNumber: phoneSchema,
  email: z.string().email("Please enter a valid email address.").max(150, "email must be at most 150 characters."),
  password: passwordSchema,
  location: z.string().max(255).optional().nullable(),
  preferredLanguage: z.string().max(10).optional().default("en"),
  accountType: z.enum(["GUEST", "FARMER"]).default("FARMER"),
});

export const loginSchema = z.object({
  usernameOrEmail: z.string().min(1, "usernameOrEmail is required."),
  password: z.string().min(1, "password is required."),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

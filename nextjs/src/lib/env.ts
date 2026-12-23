import { z } from "zod";

export const env = {
  DATABASE_URL: process.env.DATABASE_URL ?? "",
  JWT_SECRET: process.env.JWT_SECRET ?? "dev-secret-change-me-32-bytes-minimum-value",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? "7d",
  APP_URL: process.env.APP_URL ?? "http://localhost:8083",
};

export const registerSchema = z.object({
  fullName: z.string().min(2),
  username: z.string().min(3),
  phoneNumber: z.string().min(6),
  email: z.string().email(),
  password: z.string().min(8),
  location: z.string().optional().nullable(),
  accountType: z.enum(["GUEST", "FARMER"]).default("FARMER"),
});

export const loginSchema = z.object({
  usernameOrEmail: z.string().min(1),
  password: z.string().min(1),
});

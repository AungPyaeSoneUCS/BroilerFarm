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
  fullName: z.string().min(1, "အမည်အပြည့်အစုံ ဖြည့်စွက်ပါ။").max(150, "အမည်အပြည့်အစုံသည် စာလုံး ၁၅၀ ထက် မပိုရပါ။"),
  username: z.string().min(1, "အသုံးပြုသူအမည် ဖြည့်စွက်ပါ။").max(50, "အသုံးပြုသူအမည်သည် စာလုံး ၅၀ ထက် မပိုရပါ။"),
  phoneNumber: phoneSchema,
  email: z.string().email("မှန်ကန်သော အီးမေးလ်လိပ်စာ ထည့်ပါ။").max(150, "အီးမေးလ်သည် စာလုံး ၁၅၀ ထက် မပိုရပါ။"),
  password: passwordSchema,
  location: z.string().max(255).optional().nullable(),
  preferredLanguage: z.string().max(10).optional().default("my"),
  accountType: z.enum(["GUEST", "FARMER"]).default("FARMER"),
});

export const loginSchema = z.object({
  usernameOrEmail: z.string().min(1, "အသုံးပြုသူအမည် သို့မဟုတ် အီးမေးလ် ဖြည့်စွက်ပါ။"),
  password: z.string().min(1, "စကားဝှက် ဖြည့်စွက်ပါ။"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

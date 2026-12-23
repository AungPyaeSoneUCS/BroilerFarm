import bcrypt from "bcryptjs";
import { prisma } from "@/server/db/prisma";
import { signAuthToken, cookieNameFor } from "@/server/auth/jwt";

type RegisterInput = { fullName: string; username: string; phoneNumber: string; email: string; password: string; location?: string | null; accountType: "GUEST" | "FARMER" };
type LoginInput = { usernameOrEmail: string; password: string };

function toNum(v: bigint) { return Number(v); }

export async function registerUser(input: RegisterInput) {
  const existing = await prisma.user.findFirst({ where: { OR: [{ username: input.username }, { email: input.email }] } });
  if (existing) throw Object.assign(new Error("Username or email is already registered."), { status: 409 });
  const password = await bcrypt.hash(input.password, 10);
  const user = await prisma.user.create({ data: { ...input, password, role: "FREE" } });
  return issue(user);
}

export async function loginUser(input: LoginInput) {
  const user = await prisma.user.findFirst({ where: { OR: [{ username: input.usernameOrEmail }, { email: input.usernameOrEmail }] } });
  if (!user) throw Object.assign(new Error("Invalid username/email or password."), { status: 401 });
  if (user.isBanned) throw Object.assign(new Error("This account has been banned."), { status: 403 });
  const ok = await bcrypt.compare(input.password, user.password);
  if (!ok) throw Object.assign(new Error("Invalid username/email or password."), { status: 401 });
  return issue(user);
}

async function issue(user: { id: bigint; username: string; role: "FREE" | "PAID" | "ADMIN"; accountType: "GUEST" | "FARMER" }) {
  const claims = { sub: user.username, userId: String(user.id), role: user.role, accountType: user.accountType, username: user.username };
  const token = await signAuthToken(claims);
  return {
    tokenType: "Bearer",
    accessToken: token,
    expiresInSeconds: 604800,
    userId: toNum(user.id),
    username: user.username,
    role: user.role,
    accountType: user.accountType,
    cookieName: cookieNameFor(user.role, user.accountType),
  };
}

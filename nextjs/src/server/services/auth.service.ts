import bcrypt from "bcryptjs";
import { prisma } from "@/server/db/prisma";
import {
  cookieNameFor,
  getExpirationSeconds,
  signAuthToken,
  type AccountType,
  type UserRole,
} from "@/server/auth/jwt";
import {
  AccountBannedException,
  DuplicateResourceException,
  InvalidCredentialsException,
} from "@/lib/http/errors";
import type { LoginInput, RegisterInput } from "@/lib/env";

// Exact AuthResponse shape from dto/auth/AuthResponse.java.
export type AuthResponse = {
  accessToken: string;
  tokenType: "Bearer";
  expiresInSeconds: number;
  userId: number;
  username: string;
  role: UserRole;
  accountType: AccountType;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[A-Za-z]{2,}$/;

function normalizeEmail(raw: string) {
  return raw.trim().toLowerCase();
}

async function issue(user: {
  id: bigint;
  username: string;
  role: UserRole;
  accountType: AccountType;
}): Promise<AuthResponse> {
  const accessToken = await signAuthToken({
    sub: user.username,
    userId: String(user.id),
    role: user.role,
    accountType: user.accountType,
  });
  return {
    accessToken,
    tokenType: "Bearer",
    expiresInSeconds: getExpirationSeconds(),
    userId: Number(user.id),
    username: user.username,
    role: user.role,
    accountType: user.accountType,
  };
}

export function authCookieNameFor(response: AuthResponse) {
  return cookieNameFor(response.role, response.accountType);
}

export async function registerUser(input: RegisterInput): Promise<AuthResponse> {
  const fullName = input.fullName.trim();
  const username = input.username.trim();
  const email = normalizeEmail(input.email);

  if (!EMAIL_PATTERN.test(email)) throw new InvalidCredentialsException("Please enter a valid email address.");

  if (await prisma.user.findUnique({ where: { username }, select: { id: true } })) {
    throw new DuplicateResourceException(`Username '${username}' is already taken.`);
  }
  // MySQL users.email unique index is case-sensitive; check case-insensitively like AuthServiceImpl.
  const existingEmail = await prisma.user.findFirst({
    where: { email: { equals: email } },
    select: { id: true },
  });
  if (existingEmail) throw new DuplicateResourceException(`Email '${email}' is already registered.`);

  const user = await prisma.user.create({
    data: {
      fullName,
      username,
      phoneNumber: input.phoneNumber, // already normalized by phoneSchema
      email,
      password: await bcrypt.hash(input.password, 10),
      location: input.location ?? null,
      preferredLanguage: input.preferredLanguage?.trim() || "en",
      accountType: input.accountType,
      role: "FREE",
    },
  });
  return issue(user);
}

export async function loginUser(input: LoginInput): Promise<AuthResponse> {
  const lookup = input.usernameOrEmail.trim();
  const user = await prisma.user.findFirst({
    where: { OR: [{ username: lookup }, { email: lookup.toLowerCase() }] },
  });
  if (!user) throw new InvalidCredentialsException("Invalid username/email or password.");
  if (user.isBanned) throw new AccountBannedException("This account has been banned.");
  const matches = await bcrypt.compare(input.password, user.password);
  if (!matches) throw new InvalidCredentialsException("Invalid username/email or password.");
  return issue(user);
}

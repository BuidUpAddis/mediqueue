import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import type { UserRole } from "@/generated/prisma/enums";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-change-me";
const COOKIE_NAME = "mediqueue_token";

export type SessionUser = {
  id: string;
  name: string;
  email: string | null;
  role: UserRole;
  facilityId: string | null;
};

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function signToken(user: SessionUser, sessionId: string) {
  return jwt.sign({ ...user, sessionId }, JWT_SECRET, { expiresIn: "12h" });
}

export function verifyToken(token: string): (SessionUser & { sessionId: string }) | null {
  try {
    return jwt.verify(token, JWT_SECRET) as SessionUser & { sessionId: string };
  } catch {
    return null;
  }
}

export function signMagicLink(userId: string) {
  return jwt.sign({ userId, purpose: "magic" }, JWT_SECRET, { expiresIn: "30d" });
}

export function verifyMagicLink(token: string): { userId: string } | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as {
      userId: string;
      purpose?: string;
    };
    if (payload.purpose !== "magic" || !payload.userId) return null;
    return { userId: payload.userId };
  } catch {
    return null;
  }
}

export function dashboardForRole(role: UserRole) {
  switch (role) {
    case "STAFF":
      return "/staff";
    case "FACILITY_ADMIN":
      return "/admin";
    case "SUPER_ADMIN":
      return "/super";
    default:
      return "/";
  }
}

export async function createSessionForUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      facilityId: true,
      isActive: true,
    },
  });

  if (!user?.isActive) {
    throw new AuthError("Account inactive", 403);
  }

  const sessionId = randomUUID();
  await prisma.user.update({
    where: { id: user.id },
    data: { activeSession: sessionId, lastLoginAt: new Date() },
  });

  const sessionUser: SessionUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    facilityId: user.facilityId,
  };

  return {
    sessionUser,
    token: signToken(sessionUser, sessionId),
    redirectTo: dashboardForRole(user.role),
  };
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      facilityId: true,
      isActive: true,
      activeSession: true,
    },
  });

  if (!user?.isActive || user.activeSession !== payload.sessionId) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    facilityId: user.facilityId,
  };
}

export async function requireSession(roles?: UserRole[]) {
  const session = await getSession();
  if (!session) throw new AuthError("Unauthorized", 401);
  if (roles && !roles.includes(session.role)) {
    throw new AuthError("Forbidden", 403);
  }
  return session;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export { COOKIE_NAME, JWT_SECRET };

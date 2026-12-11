import type { CookieOptions, Request, Response } from "express";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import {
  authenticateUser,
  registerUser,
  signAuthToken,
} from "../services/auth.service.js";

function getCookieOptions(): CookieOptions {
  const isProd = env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  };
}

export async function register(req: Request, res: Response) {
  const user = await registerUser(req.body);
  const token = signAuthToken({ sub: user.id, email: user.email });
  res.cookie(env.COOKIE_NAME, token, getCookieOptions());
  res.status(201).json({ user });
}

export async function login(req: Request, res: Response) {
  const user = await authenticateUser(req.body.email, req.body.password);
  const token = signAuthToken({ sub: user.id, email: user.email });
  res.cookie(env.COOKIE_NAME, token, getCookieOptions());
  res.status(200).json({ user });
}

export function logout(_req: Request, res: Response) {
  res.clearCookie(env.COOKIE_NAME, {
    path: "/",
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  });
  res.status(200).json({ message: "Logged out" });
}

export async function me(req: AuthenticatedRequest, res: Response) {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { id: true, email: true, name: true, createdAt: true },
  });
  if (!user) {
    res.status(401).json({ error: "User no longer exists" });
    return;
  }
  res.status(200).json({ user });
}

import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import type { StringValue } from "ms";
import { HttpError } from "./errors.js";
import { getCookie } from "../lib/cookies.js";

export interface AuthUser {
  id: string;
  email: string;
  role: "CUSTOMER" | "OWNER";
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? "7d";

if (!JWT_SECRET) {
  throw new Error("Missing JWT_SECRET in .env");
}

if (!/^\d+(s|m|h|d|w|y)$/.test(JWT_EXPIRES_IN)) {
  throw new Error("JWT_EXPIRES_IN must be a duration such as 15m, 1d, or 7d");
}

export function signToken(user: AuthUser, expiresIn?: string): string {
  return jwt.sign(user, JWT_SECRET as string, {
    expiresIn: (expiresIn ?? process.env.JWT_EXPIRES_IN ?? "7d") as jwt.SignOptions["expiresIn"],
  });
}

export function verifyToken(token: string): AuthUser {
  return jwt.verify(token, JWT_SECRET as string) as AuthUser;
}

export function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;
  const bearer =
    header && header.startsWith("Bearer ")
      ? header.slice(7).trim()
      : null;
  const cookieToken = getCookie(req, "fifiora_session");
  const token = bearer || cookieToken;

  if (token) {
    try {
      req.user = verifyToken(token);
    } catch {
      // ignore invalid token on optional routes
    }
  }
  next();
}

export function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;
  const bearer =
    header && header.startsWith("Bearer ")
      ? header.slice(7).trim()
      : null;
  const cookieToken = getCookie(req, "fifiora_session");
  const token = bearer || cookieToken;

  if (!token) {
    return next(new HttpError(401, "Authentication required"));
  }

  try {
    req.user = verifyToken(token);
    return next();
  } catch {
    return next(new HttpError(401, "Invalid or expired token"));
  }
}

export function requireOwner(
  req: Request,
  res: Response,
  next: NextFunction
) {
  requireAuth(req, res, (err?: unknown) => {
    if (err) return next(err);
    if (!req.user || req.user.role !== "OWNER") {
      return next(new HttpError(403, "Owner access required"));
    }
    return next();
  });
}
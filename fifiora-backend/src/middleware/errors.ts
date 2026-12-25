import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";

export class HttpError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ message: "Route not found" });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      message: "Validation failed",
      errors: err.flatten(),
    });
  }

  if (err instanceof HttpError) {
    return res.status(err.status).json({
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  const pgCode = (err as { code?: string })?.code;
  if (pgCode === "23505") {
    return res.status(409).json({ message: "Resource already exists" });
  }
  if (pgCode === "23503") {
    return res.status(400).json({ message: "Invalid reference" });
  }

  console.error("Unhandled error:", err);
  return res.status(500).json({ message: "Internal server error" });
}
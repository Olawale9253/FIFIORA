import type { Response } from "express";

export function getSessionCookieAttributes(maxAge?: number) {
  const production = process.env.NODE_ENV === "production";
  const sameSite = production ? "SameSite=None" : "SameSite=Lax";
  const secure = production ? "; Secure" : "";
  const maxAgeAttribute =
    maxAge !== undefined ? `; Max-Age=${maxAge}` : "";

  return `${sameSite}${secure}${maxAgeAttribute}`;
}

export function setSessionCookie(
  res: Response,
  token: string,
  rememberMe = true
) {
  const maxAge = rememberMe ? 60 * 60 * 24 * 7 : 60 * 60 * 24;
  res.setHeader(
    "Set-Cookie",
    `fifiora_session=${encodeURIComponent(
      token
    )}; Path=/; HttpOnly; ${getSessionCookieAttributes(maxAge)}`
  );
}

export function clearSessionCookie(res: Response) {
  res.setHeader(
    "Set-Cookie",
    `fifiora_session=; Path=/; HttpOnly; ${getSessionCookieAttributes(
      0
    )}; Expires=Thu, 01 Jan 1970 00:00:00 GMT`
  );
}

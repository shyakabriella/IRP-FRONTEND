import "server-only";

import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { backendUrl } from "@/config/api";

export const SESSION_COOKIE = "irp_session";

export function backendRequest(path: string, options: RequestInit = {}, token?: string) {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (
    options.body &&
    !headers.has("Content-Type") &&
    !(options.body instanceof FormData)
  ) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  return fetch(`${backendUrl}${path}`, {
    ...options,
    headers,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
}

export const noStore = { "Cache-Control": "private, no-store" };

export function authResponse(body: unknown, status = 200, upstream?: Response) {
  const headers = new Headers(noStore);
  const retryAfter = upstream?.headers.get("retry-after");
  if (status === 429 && retryAfter) headers.set("Retry-After", retryAfter);
  return NextResponse.json(body, { status, headers });
}

export async function getSessionToken() {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export function validOrigin(request: NextRequest) {
  // Next may use the bind address as its internal URL during local development.
  const host = request.headers.get("host");
  if (!host || request.headers.get("sec-fetch-site") === "cross-site") return false;
  const protocol = process.env.NODE_ENV === "production" && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)
    ? "https:"
    : request.nextUrl.protocol;
  return request.headers.get("origin") === `${protocol}//${host}`;
}

export function setSessionCookie(request: NextRequest, response: NextResponse, token: string, expires: Date) {
  const host = request.headers.get("host") ?? "";
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: request.nextUrl.protocol === "https:" || (process.env.NODE_ENV === "production" && !local),
    sameSite: "strict",
    path: "/",
    expires,
  });
}

export function clearSession(request: NextRequest, response: NextResponse) {
  setSessionCookie(request, response, "", new Date(0));
}

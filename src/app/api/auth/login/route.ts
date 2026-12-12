import type { NextRequest } from "next/server";
import { readUser } from "@/lib/auth";
import { authResponse, backendRequest, setSessionCookie, validOrigin } from "@/lib/server-api";

export async function POST(request: NextRequest) {
  if (!validOrigin(request)) return authResponse({ message: "Invalid request origin." }, 403);

  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const password = body?.password;
  if (!/^[^\s@]+@[^\s@]+$/.test(email) || email.length > 255) {
    return authResponse({ message: "Enter a valid email address." }, 422);
  }
  if (typeof password !== "string" || !password || new TextEncoder().encode(password).length > 72) {
    return authResponse({ message: "Enter a password of at most 72 bytes." }, 422);
  }

  try {
    const upstream = await backendRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, device_name: "ASHBHUB IRP Web" }),
    });

    switch (upstream.status) {
      case 401:
      case 422:
        return authResponse({ message: "The provided credentials are incorrect or the account is unavailable." }, upstream.status);
      case 403:
        return authResponse({ message: "Your account is unavailable." }, 403);
      case 429:
        return authResponse({ message: "Too many login attempts. Please try again later." }, 429, upstream);
    }

    if (!upstream.ok) return authResponse({ message: "Authentication service unavailable." }, 503);

    const { data } = await upstream.json();
    const user = readUser(data?.user);
    const expires = new Date(data?.expires_at);
    if (!user || data.token_type !== "Bearer" || typeof data.access_token !== "string" ||
        !data.access_token || !(expires.getTime() > Date.now())) {
      return authResponse({ message: "Invalid authentication response." }, 502);
    }

    const response = authResponse({ data: { user } });
    setSessionCookie(request, response, data.access_token, expires);
    return response;
  } catch {
    return authResponse({ message: "Cannot connect to the authentication service." }, 503);
  }
}

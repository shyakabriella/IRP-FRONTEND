import type { NextRequest } from "next/server";
import { verifySession } from "@/lib/auth";
import { authResponse, clearSession, getSessionToken } from "@/lib/server-api";

export async function GET(request: NextRequest) {
  const session = await verifySession(await getSessionToken());
  if (session.user) return authResponse({ data: session.user });

  const message = session.status === 401 ? "Unauthenticated."
    : session.status === 403 ? "Your account is unavailable."
      : "Authentication service unavailable.";
  const response = authResponse({ message }, session.status);
  if (session.status === 401 || session.status === 403) clearSession(request, response);
  return response;
}

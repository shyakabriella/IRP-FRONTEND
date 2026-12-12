import type { NextRequest } from "next/server";
import { authResponse, backendRequest, clearSession, getSessionToken, validOrigin } from "@/lib/server-api";

export async function POST(request: NextRequest) {
  if (!validOrigin(request)) return authResponse({ message: "Invalid request origin." }, 403);

  const token = await getSessionToken();
  let revocationConfirmed = true;
  if (token) {
    try {
      const upstream = await backendRequest("/auth/logout", { method: "POST" }, token);
      revocationConfirmed = upstream.ok || upstream.status === 401;
    } catch {
      revocationConfirmed = false;
    }
  }

  const response = authResponse({ revocationConfirmed }, revocationConfirmed ? 200 : 503);
  clearSession(request, response);
  return response;
}

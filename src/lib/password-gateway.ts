import "server-only";

import type { NextRequest } from "next/server";
import { verifySession } from "@/lib/auth";
import { authResponse, backendRequest, clearSession, getSessionToken, validOrigin } from "@/lib/server-api";

type Action = "forgot-password" | "reset-password" | "change-password";

export async function passwordRequest(request: NextRequest, action: Action) {
  if (!validOrigin(request)) return authResponse({ message: "Invalid request origin." }, 403);

  const token = action === "change-password" ? await getSessionToken() : undefined;
  if (action === "change-password") {
    const session = await verifySession(token);
    if (!session.user) {
      const response = authResponse({ message: "Your session could not be verified." }, session.status);
      if (session.status === 401 || session.status === 403) clearSession(request, response);
      return response;
    }
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return authResponse({ message: "Invalid request." }, 422);
  const { email, password, password_confirmation, current_password } = body;
  const fields = action === "forgot-password" ? { email }
    : action === "reset-password" ? { email, token: body.token, password, password_confirmation }
      : { current_password, password, password_confirmation };

  try {
    const upstream = await backendRequest(`/auth/${action}`, {
      method: "POST",
      body: JSON.stringify(fields),
    }, token);
    if (upstream.status === 429) {
      return authResponse({ message: "Too many attempts. Please try again later." }, 429, upstream);
    }
    if (upstream.status === 422) {
      const errors = (await upstream.json()).errors;
      const message = errors?.current_password ? "Check your current password."
        : action === "reset-password" && errors?.email ? "The reset request is invalid or expired."
          : errors?.password?.includes("Choose a different password.") ? "Choose a different password."
            : "Check the required fields and password requirements.";
      return authResponse({ message }, 422);
    }
    if (upstream.status === 401 || upstream.status === 403) {
      const response = authResponse({ message: "Your session is unavailable." }, upstream.status);
      if (token) clearSession(request, response);
      return response;
    }
    if (!upstream.ok || (await upstream.json()).success !== true) {
      return authResponse({ message: "Password service unavailable." }, 503);
    }

    const message = action === "forgot-password" ? "If the account is eligible, a password reset link will be sent."
      : action === "reset-password" ? "Password reset. Sign in with your new password."
        : "Password changed. Sign in with your new password.";
    const response = authResponse({ message });
    if (action !== "forgot-password") clearSession(request, response);
    return response;
  } catch {
    return authResponse({ message: "Password service unavailable." }, 503);
  }
}

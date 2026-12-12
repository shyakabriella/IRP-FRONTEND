import "server-only";

import type { NextRequest } from "next/server";
import { verifySession } from "@/lib/auth";
import {
  authResponse,
  backendRequest,
  clearSession,
  getSessionToken,
  validOrigin,
} from "@/lib/server-api";

type Action =
  | "sessions"
  | "login-history"
  | "revoke-session"
  | "logout-all";

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object") {
    throw new Error("Invalid API response.");
  }

  return value as Record<string, unknown>;
}

function safePage(payload: unknown, action: Action) {
  const envelope = object(payload);
  const page = object(envelope.data);

  if (!Array.isArray(page.data)) {
    throw new Error("Invalid collection.");
  }

  if (
    typeof page.current_page !== "number" ||
    typeof page.last_page !== "number" ||
    typeof page.total !== "number"
  ) {
    throw new Error("Invalid pagination.");
  }

  const records = page.data.map((value: unknown) => {
    const row = object(value);

    if (action === "sessions") {
      return {
        id: row.id,
        device_name: row.device_name,
        created_at: row.created_at,
        last_used_at: row.last_used_at,
        expires_at: row.expires_at,
        current_device: row.current_device === true,
      };
    }

    return {
      id: row.id,
      event: row.event,
      successful: row.successful === true,
      ip_address: row.ip_address,
      device_name: row.device_name,
      created_at: row.created_at,
    };
  });

  return {
    data: records,
    current_page: page.current_page,
    last_page: page.last_page,
    total: page.total,
  };
}

export async function accountRequest(
  request: NextRequest,
  action: Action,
  id?: string,
) {
  const reading =
    action === "sessions" || action === "login-history";

  const method = reading
    ? "GET"
    : action === "revoke-session"
      ? "DELETE"
      : "POST";

  if (request.method !== method) {
    return authResponse({ message: "Method not allowed." }, 405);
  }

  if (!reading && !validOrigin(request)) {
    return authResponse({ message: "Invalid request origin." }, 403);
  }

  const token = await getSessionToken();
  const session = await verifySession(token);

  if (!session.user || !token) {
    const response = authResponse(
      { message: "Your session could not be verified." },
      session.status,
    );

    if (session.status === 401 || session.status === 403) {
      clearSession(request, response);
    }

    return response;
  }

  if (session.user.must_change_password && action !== "logout-all") {
    return authResponse(
      { message: "Change your password before proceeding." },
      403,
    );
  }

  let path: string;

  if (reading) {
    const page = request.nextUrl.searchParams.get("page") ?? "1";

    if (!/^[1-9]\d{0,5}$/.test(page)) {
      return authResponse({ message: "Invalid page number." }, 422);
    }

    path = `/auth/${action}?page=${page}`;
  } else if (action === "revoke-session") {
    if (!id || !/^[1-9]\d{0,19}$/.test(id)) {
      return authResponse({ message: "Invalid session." }, 422);
    }

    path = `/auth/sessions/${id}`;
  } else {
    path = "/auth/logout-all";
  }

  try {
    const upstream = await backendRequest(
      path,
      { method },
      token,
    );

    if (!upstream.ok) {
      const messages: Record<number, string> = {
        401: "Your session has expired.",
        403: "This action is not permitted.",
        404: "The session is unavailable.",
        422: "Invalid request.",
        429: "Too many requests. Try again later.",
      };

      const status = upstream.status >= 500
        ? 503
        : upstream.status;

      const response = authResponse(
        {
          message: messages[status]
            ?? "Account security request failed.",
        },
        status,
        upstream,
      );

      if (upstream.status === 401) {
        clearSession(request, response);
      }

      return response;
    }

    const payload = await upstream.json();

    if (payload.success !== true) {
      return authResponse(
        { message: "Unexpected security response." },
        502,
      );
    }

    if (reading) {
      return authResponse({ data: safePage(payload, action) });
    }

    if (action === "logout-all") {
      const response = authResponse({
        message: "All devices signed out.",
        signedOut: true,
      });

      clearSession(request, response);
      return response;
    }

    // Determine whether the current device was revoked.
    const remainingSession = await verifySession(token);

    const signedOut = remainingSession.status === 401
      || remainingSession.status === 403;

    const response = authResponse({
      message: "Device session revoked.",
      signedOut,
    });

    if (signedOut) {
      clearSession(request, response);
    }

    return response;

  } catch {
    return authResponse(
      { message: "Account security service unavailable." },
      503,
    );
  }
}

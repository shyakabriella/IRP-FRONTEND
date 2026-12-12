import "server-only";

import type { NextRequest } from "next/server";

import { getSession } from "@/lib/auth";

import {
  authResponse,
  backendRequest,
  clearSession,
  validOrigin,
} from "@/lib/server-api";

type Context = {
  params: Promise<{ path: string[] }>;
};

const identifier =
  /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/i;

function allowed(parts: string[], method: string) {
  if (
    parts[0] !== "hotels" ||
    !identifier.test(parts[1] ?? "")
  ) return false;

  if (
    method === "GET" &&
    parts.length === 4 &&
    parts[2] === "session-workspace" &&
    parts[3] === "outlets"
  ) return true;

  if (
    parts[2] !== "outlets" ||
    !identifier.test(parts[3] ?? "")
  ) return false;

  if (
    method === "GET" &&
    parts.length === 6 &&
    parts[4] === "session-workspace" &&
    ["options", "statistics"].includes(parts[5])
  ) return true;

  if (parts[4] !== "customer-sessions") {
    return false;
  }

  if (method === "GET" && parts.length === 5) {
    return true;
  }

  if (!identifier.test(parts[5] ?? "")) {
    return false;
  }

  if (method === "GET") {
    return parts.length === 6 ||
      (
        parts.length === 7 &&
        ["participants", "history"].includes(parts[6])
      );
  }

  if (method === "POST") {
    return parts.length === 7 &&
      [
        "approve",
        "reject",
        "request-payment",
        "close",
        "invitations",
      ].includes(parts[6]);
  }

  if (method === "DELETE") {
    return parts.length === 8 &&
      parts[6] === "participants" &&
      identifier.test(parts[7]);
  }

  return false;
}

async function handle(
  request: NextRequest,
  context: Context,
) {
  const session = await getSession();

  if (!session.user || !session.token) {
    const response = authResponse(
      { message: "Authentication required." },
      session.status,
    );

    if (session.status === 401 || session.status === 403) {
      clearSession(request, response);
    }

    return response;
  }

  console.info("[CUSTOMER_SESSION_ACCESS]", {
    mustChangePassword: session.user.must_change_password,
    viewCustomerSessions:
      session.user.capabilities.module01.view_customer_sessions,
    viewMenu:
      session.user.capabilities.module01.view_menu,
    viewQrCodes:
      session.user.capabilities.module01.view_qr_codes,
  });

  if (
    session.user.must_change_password ||
    !session.user.capabilities.module01.view_customer_sessions
  ) {
    return authResponse(
      { message: "Customer session access denied." },
      403,
    );
  }

  const method = request.method;

  if (method !== "GET" && !validOrigin(request)) {
    return authResponse(
      { message: "Invalid request origin." },
      403,
    );
  }

  const { path: parts } = await context.params;

  if (!allowed(parts, method)) {
    return authResponse(
      { message: "Customer session endpoint unavailable." },
      404,
    );
  }

  const path = parts.join("/");

  const query = new URLSearchParams();

  for (const [key, value] of request.nextUrl.searchParams) {
    if (
      !["page", "search", "status"].includes(key) ||
      value.length > 100 ||
      query.has(key)
    ) {
      return authResponse(
        { message: "Invalid query parameters." },
        422,
      );
    }

    query.set(key, value);
  }

  let body: string | undefined;

  if (method !== "GET") {
    const raw = await request.text();

    if (new TextEncoder().encode(raw).length > 8192) {
      return authResponse(
        { message: "Request is too large." },
        413,
      );
    }

    let data: Record<string, unknown>;

    try {
      data = JSON.parse(raw || "{}");

      if (
        !data ||
        typeof data !== "object" ||
        Array.isArray(data)
      ) throw new Error("Invalid data");

    } catch {
      return authResponse(
        { message: "Invalid request data." },
        422,
      );
    }

    if (
      path.endsWith("/reject") ||
      path.endsWith("/close") ||
      method === "DELETE"
    ) {
      if (
        typeof data.reason !== "string" ||
        !data.reason.trim() ||
        data.reason.length > 1000
      ) {
        return authResponse(
          { message: "A valid reason is required." },
          422,
        );
      }

      const payload: Record<string, unknown> = {
        reason: data.reason.trim(),
      };

      if (path.endsWith("/close")) {
        if (
          data.status !== "completed" &&
          data.status !== "cancelled"
        ) {
          return authResponse(
            { message: "Invalid closure status." },
            422,
          );
        }

        payload.status = data.status;
      }

      body = JSON.stringify(payload);

    } else {
      body = "{}";
    }
  }

  try {
    const upstream = await backendRequest(
      `/${path}${query.size ? `?${query}` : ""}`,
      { method, body },
      session.token,
    );

    if (upstream.status === 401) {
      const response = authResponse(
        { message: "Your session has expired." },
        401,
      );

      clearSession(request, response);

      return response;
    }

    const payload = await upstream.json().catch(() => null);

    if (!upstream.ok) {
      const status =
        upstream.status >= 500 ? 503 : upstream.status;

      return authResponse(
        {
          message:
            status === 422
              ? payload?.message ?? "Check the request."
              : status === 403
                ? "This operation is not authorized."
                : status === 404
                  ? "Customer session not found."
                  : status === 429
                    ? "Too many requests."
                    : "Customer session operation unavailable.",
          errors: status === 422
            ? payload?.errors
            : undefined,
        },
        status,
        upstream,
      );
    }

    if (!payload || typeof payload !== "object") {
      return authResponse(
        { message: "Invalid session response." },
        502,
      );
    }

    function clean(value: unknown): unknown {
      if (Array.isArray(value)) {
        return value.map(clean);
      }

      if (value && typeof value === "object") {
        return Object.fromEntries(
          Object.entries(value)
            .filter(([key]) =>
              ![
                "token_hash",
                "active_slot",
                "links",
                "first_page_url",
                "last_page_url",
                "next_page_url",
                "prev_page_url",
                "path",
              ].includes(key)
            )
            .map(([key, item]) => [key, clean(item)]),
        );
      }

      return value;
    }

    const response = authResponse(
      clean(payload),
      upstream.status,
    );

    response.headers.set("Referrer-Policy", "no-referrer");

    return response;

  } catch {
    return authResponse(
      { message: "Unable to connect to customer session services." },
      503,
    );
  }
}

export const GET = handle;
export const POST = handle;
export const DELETE = handle;

import type { NextRequest } from "next/server";

import { getSession } from "@/lib/auth";

import {
  authResponse,
  backendRequest,
  clearSession,
  validOrigin,
} from "@/lib/server-api";

import {
  settingsCategories,
  type SettingsCategoryKey,
} from "@/types/settings";

const ulid = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/i;

const validCategory = (value: string) =>
  settingsCategories.includes(
    value as SettingsCategoryKey,
  );

function validRoute(method: string, parts: string[]) {
  if (
    method === "GET" &&
    parts.length === 2 &&
    parts[0] === "configuration" &&
    parts[1] === "defaults"
  ) {
    return true;
  }

  if (
    parts[0] !== "hotels" ||
    !ulid.test(parts[1] ?? "") ||
    parts[2] !== "configuration"
  ) {
    return false;
  }

  if (method === "GET" && parts.length === 3) {
    return true;
  }

  if (method === "GET" && parts.length === 4) {
    return (
      parts[3] === "categories" ||
      validCategory(parts[3])
    );
  }

  if (method === "PATCH" && parts.length === 4) {
    return validCategory(parts[3]);
  }

  if (method === "POST" && parts.length === 5) {
    return (
      validCategory(parts[3]) &&
      parts[4] === "reset"
    );
  }

  return false;
}

function safeValue(
  value: unknown,
  depth = 0,
): boolean {
  if (depth > 8) return false;

  if (value === null) return true;

  if (typeof value === "boolean") return true;

  if (typeof value === "number") {
    return Number.isFinite(value);
  }

  if (typeof value === "string") {
    return value.length <= 10000;
  }

  if (Array.isArray(value)) {
    return (
      value.length <= 100 &&
      value.every((item) =>
        safeValue(item, depth + 1),
      )
    );
  }

  if (typeof value === "object") {
    const entries = Object.entries(value);

    return (
      entries.length <= 100 &&
      entries.every(
        ([key, item]) =>
          !["__proto__", "prototype", "constructor"].includes(key) &&
          key.length <= 100 &&
          safeValue(item, depth + 1),
      )
    );
  }

  return false;
}

type Context = {
  params: Promise<{ path: string[] }>;
};

async function forward(
  request: NextRequest,
  context: Context,
) {
  const { path } = await context.params;

  const method = request.method;

  if (!validRoute(method, path)) {
    return authResponse(
      { message: "Settings endpoint unavailable." },
      404,
    );
  }

  if (method !== "GET" && !validOrigin(request)) {
    return authResponse(
      { message: "Invalid request origin." },
      403,
    );
  }

  const session = await getSession();

  if (!session.user || !session.token) {
    const response = authResponse(
      { message: "Authentication required." },
      session.status,
    );

    if (
      session.status === 401 ||
      session.status === 403
    ) {
      clearSession(request, response);
    }

    return response;
  }

  if (session.user.must_change_password) {
    return authResponse(
      { message: "Change your password before continuing." },
      403,
    );
  }

  let body: string | undefined;

  if (method === "PATCH") {
    try {
      const raw = await request.text();

      if (new TextEncoder().encode(raw).length > 65536) {
        return authResponse(
          { message: "Request is too large." },
          413,
        );
      }

      const parsed = JSON.parse(raw);

      if (
        !parsed ||
        typeof parsed !== "object" ||
        Array.isArray(parsed) ||
        Object.keys(parsed).length !== 1 ||
        !parsed.settings ||
        typeof parsed.settings !== "object" ||
        Array.isArray(parsed.settings) ||
        Object.keys(parsed.settings).length < 1 ||
        Object.keys(parsed.settings).length > 50 ||
        !safeValue(parsed.settings)
      ) {
        throw new Error("Invalid settings data.");
      }

      body = JSON.stringify({
        settings: parsed.settings,
      });
    } catch {
      return authResponse(
        { message: "Invalid settings request." },
        422,
      );
    }
  }

  try {
    const response = await backendRequest(
      `/${path.join("/")}`,
      { method, body },
      session.token,
    );

    if (response.status >= 500) {
      return authResponse(
        { message: "Settings service is temporarily unavailable." },
        503,
      );
    }

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      const messages: Record<number, string> = {
        401: "Your session has expired.",
        403: "You do not have permission for this setting.",
        404: "The property or configuration is unavailable.",
        409: "This operation conflicts with the current property state.",
        422: "Please check your settings values.",
        429: "Too many requests. Try again shortly.",
      };

      const result = authResponse(
        {
          message:
            messages[response.status] ??
            "Settings request failed.",
          errors:
            response.status === 422
              ? payload?.errors
              : undefined,
        },
        response.status,
        response,
      );

      if (response.status === 401) {
        clearSession(request, result);
      }

      return result;
    }

    if (!payload || typeof payload !== "object") {
      return authResponse(
        { message: "Invalid settings response." },
        502,
      );
    }

    return authResponse(payload, response.status);
  } catch {
    return authResponse(
      { message: "Settings service is temporarily unavailable." },
      503,
    );
  }
}

export {
  forward as GET,
  forward as PATCH,
  forward as POST,
};

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";

import {
  authResponse,
  backendRequest,
  clearSession,
  validOrigin,
  noStore,
} from "@/lib/server-api";

const id = "[0-7][0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{25}";

const hotel = `hotels/${id}`;
const outlet = `${hotel}/outlets/${id}`;
const tables = `${outlet}/tables`;
const table = `${tables}/${id}`;

const allowed: Record<string, RegExp[]> = {
  GET: [
    new RegExp(`^${hotel}/table-workspace/outlets$`),
    new RegExp(
      `^${outlet}/table-workspace/(options|statistics)$`,
    ),
    new RegExp(`^${tables}$`),
    new RegExp(`^${table}(/history)?$`),
  ],
  POST: [
    new RegExp(`^${tables}(/bulk)?$`),
  ],
  PATCH: [
    new RegExp(
      `^${table}(/(activate|deactivate|status))?$`,
    ),
  ],
  PUT: [
    new RegExp(`^${tables}/layout$`),
  ],
};

type Context = {
  params: Promise<{ path: string[] }>;
};

async function forward(
  request: NextRequest,
  context: Context,
) {
  const parts = (await context.params).path;

  if (!parts.every(
    (part) => /^[A-Za-z0-9-]+$/.test(part),
  )) {
    return authResponse(
      { message: "Invalid table endpoint." },
      404,
    );
  }

  const path = parts.join("/");

  if (process.env.NODE_ENV === "development") {
    console.info("[TABLE_GATEWAY]", {
      path,
      matchingRules: Object.entries(allowed)
        .filter(([, rules]) =>
          rules.some((rule) => rule.test(path))
        )
        .map(([method]) => method),
    });
  }

  const method = request.method;

  if (
    !allowed[method]?.some(
      (pattern) => pattern.test(path),
    )
  ) {
    return authResponse(
      { message: "Table endpoint unavailable." },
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

  if (
    session.user.must_change_password ||
    !session.user.capabilities.module01.view_tables
  ) {
    return authResponse(
      { message: "Table management access denied." },
      403,
    );
  }

  let body: string | undefined;

  if (method !== "GET") {
    try {
      const raw = await request.text();

      if (new TextEncoder().encode(raw).length > 131072) {
        return authResponse(
          { message: "Request is too large." },
          413,
        );
      }

      if (raw) {
        const parsed = JSON.parse(raw);

        if (
          !parsed ||
          typeof parsed !== "object" ||
          Array.isArray(parsed)
        ) {
          throw new Error("Invalid payload.");
        }

        body = JSON.stringify(parsed);
      }
    } catch {
      return authResponse(
        { message: "Invalid table request." },
        422,
      );
    }
  }

  const query = new URLSearchParams();

  for (const key of [
    "page",
    "per_page",
    "area_page",
    "search",
    "status",
    "service_status",
    "shape",
    "area_public_id",
  ]) {
    const value = request.nextUrl.searchParams.get(key);

    if (value !== null && value.length <= 150) {
      query.set(key, value);
    }
  }

  try {
    const response = await backendRequest(
      `/${path}${query.size ? `?${query}` : ""}`,
      { method, body },
      session.token,
    );

    if (response.status === 204) {
      return new NextResponse(null, {
        status: 204,
        headers: noStore,
      });
    }

    if (response.status >= 500) {
      return authResponse(
        { message: "Table service temporarily unavailable." },
        503,
      );
    }

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      const result = authResponse(
        {
          message:
            response.status === 403
              ? "You are not authorized for this operation."
              : response.status === 404
                ? "Table resource unavailable."
                : response.status === 422
                  ? "Please check the table configuration."
                  : "Table request failed.",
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
        { message: "Invalid table response." },
        502,
      );
    }

    // Avoid forwarding Laravel pagination links containing
    // internal backend URLs.
    const clean = { ...payload };

    delete clean.links;

    if (clean.meta && typeof clean.meta === "object") {
      clean.meta = {
        current_page: clean.meta.current_page,
        last_page: clean.meta.last_page,
        total: clean.meta.total,
        per_page: clean.meta.per_page,
      };
    }

    if (
      clean.data &&
      typeof clean.data === "object" &&
      !Array.isArray(clean.data) &&
      Array.isArray(clean.data.data)
    ) {
      clean.data = {
        data: clean.data.data,
        current_page: clean.data.current_page,
        last_page: clean.data.last_page,
        total: clean.data.total,
      };
    }

    return authResponse(clean, response.status);
  } catch {
    return authResponse(
      { message: "Table service temporarily unavailable." },
      503,
    );
  }
}

export {
  forward as GET,
  forward as POST,
  forward as PATCH,
  forward as PUT,
};

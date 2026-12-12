import "server-only";

import { NextResponse, type NextRequest } from "next/server";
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

const id = "[0-7][0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{25}";

const hotel = `hotels/${id}`;

const outlet = `${hotel}/outlets/${id}`;

const table = `${outlet}/tables/${id}/qr-code`;

const rules = {
  GET: [
    new RegExp(`^${hotel}/qr-workspace/outlets$`),
    new RegExp(`^${outlet}/qr-workspace/(options|statistics|tables)$`),
    new RegExp(`^${outlet}/qr-codes$`),
    new RegExp(`^${table}$`),
    new RegExp(`^${table}/(download|print|history)$`),
  ],
  POST: [
    new RegExp(`^${outlet}/qr-codes/bulk$`),
    new RegExp(`^${table}/(generate|regenerate|revoke)$`),
  ],
};

const queryKeys = new Set([
  "page",
  "per_page",
  "search",
  "status",
]);

async function handle(
  request: NextRequest,
  context: Context,
  method: "GET" | "POST",
) {
  const session = await getSession();

  if (!session.user || !session.token) {
    const response = authResponse(
      { message: "Your session is unavailable." },
      session.status,
    );

    if (session.status === 401 || session.status === 403) {
      clearSession(request, response);
    }

    return response;
  }

  if (
    session.user.must_change_password ||
    !session.user.capabilities.module01.view_qr_codes
  ) {
    return authResponse(
      { message: "QR Code Management is not authorized." },
      403,
    );
  }

  if (method === "POST" && !validOrigin(request)) {
    return authResponse(
      { message: "Invalid request origin." },
      403,
    );
  }

  const { path: segments } = await context.params;

  const path = segments.join("/");

  if (!rules[method].some((rule) => rule.test(path))) {
    return authResponse(
      { message: "QR endpoint unavailable." },
      404,
    );
  }

  const query = new URLSearchParams();

  for (const [key, value] of request.nextUrl.searchParams) {
    if (
      !queryKeys.has(key) ||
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

  if (method === "POST") {
    const raw = await request.text();

    if (new TextEncoder().encode(raw).length > 16384) {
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
      ) {
        throw new Error("Invalid request");
      }
    } catch {
      return authResponse(
        { message: "Invalid request data." },
        422,
      );
    }

    if (path.endsWith("/bulk")) {
      if (
        !Array.isArray(data.tables) ||
        data.tables.length < 1 ||
        data.tables.length > 100 ||
        !data.tables.every(
          (value: unknown) =>
            typeof value === "string" &&
            new RegExp(`^${id}$`).test(value),
        ) ||
        new Set(data.tables.map(String)).size !== data.tables.length
      ) {
        return authResponse(
          { message: "Select between 1 and 100 unique tables." },
          422,
        );
      }

      body = JSON.stringify({ tables: data.tables });

    } else if (
      path.endsWith("/regenerate") ||
      path.endsWith("/revoke")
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

      body = JSON.stringify({
        reason: data.reason.trim(),
      });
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

    const contentType =
      upstream.headers.get("content-type") ?? "";

    if (upstream.status === 401) {
      const response = authResponse(
        { message: "Your session has expired." },
        401,
      );

      clearSession(request, response);

      return response;
    }

    if (upstream.ok && path.endsWith("/download")) {
      if (!contentType.includes("image/svg+xml")) {
        return authResponse(
          { message: "Invalid QR image response." },
          502,
        );
      }

      return new NextResponse(await upstream.arrayBuffer(), {
        status: 200,
        headers: {
          "Content-Type": "image/svg+xml",
          "Content-Disposition": 'attachment; filename="table-qr.svg"',
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
          "Referrer-Policy": "no-referrer",
          "Content-Security-Policy": "default-src 'none'; sandbox",
        },
      });
    }

    if (upstream.ok && path.endsWith("/print")) {
      if (!contentType.includes("text/html")) {
        return authResponse(
          { message: "Invalid printable card response." },
          502,
        );
      }

      return new NextResponse(await upstream.text(), {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
          "Referrer-Policy": "no-referrer",
          "Content-Security-Policy":
            "default-src 'none'; img-src data:; style-src 'unsafe-inline'; frame-ancestors 'none'; sandbox",
        },
      });
    }

    if (upstream.ok && contentType.includes("application/json")) {
      const result = await upstream.json();

      if (result && typeof result === "object") {
        delete result.links;

        if (result.meta) delete result.meta.links;

        if (
          result.data &&
          !Array.isArray(result.data) &&
          typeof result.data === "object"
        ) {
          for (const key of [
            "links",
            "first_page_url",
            "last_page_url",
            "next_page_url",
            "prev_page_url",
            "path",
          ]) {
            delete result.data[key];
          }
        }
      }

      return authResponse(result, upstream.status);
    }

    if (upstream.status === 422) {
      const result = await upstream.json().catch(() => null);

      return authResponse(
        {
          message: result?.message ?? "Check the request.",
          errors: result?.errors ?? {},
        },
        422,
      );
    }

    const messages: Record<number, string> = {
      403: "You are not authorized for this operation.",
      404: "The requested table or QR code was not found.",
      409: "This operation conflicts with the current QR status.",
      429: "Too many requests. Please try again shortly.",
    };

    const status = upstream.status >= 500 ? 503 : upstream.status;

    return authResponse(
      { message: messages[status] ?? "QR service unavailable." },
      status,
      upstream,
    );

  } catch {
    return authResponse(
      { message: "Unable to connect to QR services." },
      503,
    );
  }
}

export function GET(request: NextRequest, context: Context) {
  return handle(request, context, "GET");
}

export function POST(request: NextRequest, context: Context) {
  return handle(request, context, "POST");
}

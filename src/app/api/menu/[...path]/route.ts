import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import { getSession } from "@/lib/auth";

import {
  authResponse,
  backendRequest,
  clearSession,
  validOrigin,
} from "@/lib/server-api";

import routes from "@/modules/menu/routes.json";

type Context = {
  params: Promise<{ path: string[] }>;
};

const identifier =
  /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/i;

function matches(
  template: string,
  segments: string[],
) {
  const expected = template.split("/");

  if (expected.length !== segments.length) {
    return false;
  }

  return expected.every((part, index) => {
    if (
      part === "{image}" &&
      expected[expected.length - 1] === "preview" &&
      segments[index] === "cover"
    ) {
      return true;
    }

    if (part === "{type}") {
      return [
        "menu",
        "category",
        "item",
        "variant",
        "modifier_group",
        "modifier",
      ].includes(segments[index]);
    }

    if (/^\{[a-zA-Z_]+\}$/.test(part)) {
      return identifier.test(segments[index]);
    }

    return part === segments[index];
  });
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

  if (
    session.user.must_change_password ||
    !session.user.capabilities.module01.view_menu
  ) {
    return authResponse(
      { message: "Menu access denied." },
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

  const { path: segments } = await context.params;

  const route = routes.find((entry) =>
    entry.methods.includes(method) &&
    matches(entry.path, segments)
  );

  if (!route) {
    return authResponse(
      { message: "Menu endpoint unavailable." },
      404,
    );
  }

  const query = new URLSearchParams();

  for (const [key, value] of request.nextUrl.searchParams) {
    if (
      !["page", "search", "status"].includes(key) ||
      query.has(key) ||
      value.length > 150
    ) {
      return authResponse(
        { message: "Invalid query parameters." },
        422,
      );
    }

    query.set(key, value);
  }

  let body: string | ArrayBuffer | undefined;
  const headers: Record<string, string> = {};

  if (method !== "GET") {
    const contentType =
      request.headers.get("content-type") ?? "";

    if (
      route.action === "upload" &&
      contentType.startsWith("multipart/form-data;")
    ) {
      const declaredLength = Number(
        request.headers.get("content-length") ?? 0
      );

      if (declaredLength > 6 * 1024 * 1024) {
        return authResponse(
          { message: "Image upload is too large." },
          413,
        );
      }

      body = await request.arrayBuffer();

      if (body.byteLength > 6 * 1024 * 1024) {
        return authResponse(
          { message: "Image upload is too large." },
          413,
        );
      }

      headers["Content-Type"] = contentType;

    } else {
      const raw = await request.text();

      if (new TextEncoder().encode(raw).length > 65536) {
        return authResponse(
          { message: "Request is too large." },
          413,
        );
      }

      try {
        const data = JSON.parse(raw || "{}");

        if (
          !data ||
          typeof data !== "object" ||
          Array.isArray(data)
        ) throw new Error();

        body = JSON.stringify(data);

        headers["Content-Type"] = "application/json";

      } catch {
        return authResponse(
          { message: "Invalid request data." },
          422,
        );
      }
    }
  }

  try {
    const upstream = await backendRequest(
      `/${segments.join("/")}${query.size ? `?${query}` : ""}`,
      {
        method,
        body,
        headers,
      },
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

    if (upstream.status === 204) {
      return new NextResponse(null, {
        status: 204,
        headers: {
          "Cache-Control": "private, no-store",
        },
      });
    }

    if (route.action === "preview" && upstream.ok) {
      const mime = upstream.headers.get("content-type") ?? "";

      if (!["image/jpeg", "image/png", "image/webp"].includes(mime)) {
        return authResponse(
          { message: "Invalid image response." },
          502,
        );
      }

      const bytes = await upstream.arrayBuffer();

      if (bytes.byteLength > 5242880) {
        return authResponse(
          { message: "Image response too large." },
          502,
        );
      }

      return new NextResponse(bytes, {
        status: 200,
        headers: {
          "Content-Type": mime,
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
          "Referrer-Policy": "no-referrer",
          "Content-Disposition": "inline",
        },
      });
    }

    const result = await upstream.json().catch(() => null);

    if (!upstream.ok) {
      const status =
        upstream.status >= 500 ? 503 : upstream.status;

      return authResponse({
        message:
          status === 422
            ? result?.message ?? "Check the form."
            : status === 403
              ? "This operation is not authorized."
              : status === 404
                ? "Menu record not found."
                : status === 429
                  ? "Too many requests. Try again shortly."
                  : "Menu operation unavailable.",
        errors: status === 422
          ? result?.errors
          : undefined,
      }, status, upstream);
    }

    if (!result || typeof result !== "object") {
      return authResponse(
        { message: "Invalid menu response." },
        502,
      );
    }

    function sanitize(value: unknown): unknown {
      if (Array.isArray(value)) {
        return value.map(sanitize);
      }

      if (value && typeof value === "object") {
        return Object.fromEntries(
          Object.entries(value)
            .filter(([key]) =>
              ![
                "storage_path",
                "links",
                "path",
                "first_page_url",
                "last_page_url",
                "next_page_url",
                "prev_page_url",
              ].includes(key)
            )
            .map(([key, item]) => [
              key,
              sanitize(item),
            ]),
        );
      }

      return value;
    }

    return authResponse(
      sanitize(result),
      upstream.status,
    );

  } catch {
    return authResponse(
      { message: "Unable to connect to menu services." },
      503,
    );
  }
}

export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const PUT = handle;
export const DELETE = handle;

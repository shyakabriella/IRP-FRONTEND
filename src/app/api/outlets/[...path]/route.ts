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

const id = "[0-7][0-9A-HJKMNP-TV-Z]{25}";
const base = `hotels/${id}/outlets`;
const outlet = `${base}/${id}`;

const allowed: Record<string, RegExp[]> = {
  GET: [
    new RegExp(`^${base}(/options)?$`, "i"),
    new RegExp(
      `^${outlet}(/(areas|stations|hours|members|eligible-employees))?$`,
      "i",
    ),
  ],
  POST: [
    new RegExp(`^${base}$`, "i"),
    new RegExp(
      `^${outlet}/(open|close|areas|stations|members)$`,
      "i",
    ),
  ],
  PATCH: [
    new RegExp(
      `^${outlet}(/(activate|deactivate))?$`,
      "i",
    ),
  ],
  PUT: [
    new RegExp(`^${outlet}/hours$`, "i"),
    new RegExp(
      `^${outlet}/(areas|stations)/${id}$`,
      "i",
    ),
  ],
  DELETE: [
    new RegExp(`^${outlet}$`, "i"),
    new RegExp(
      `^${outlet}/(areas|stations)/${id}$`,
      "i",
    ),
    new RegExp(
      `^${outlet}/members/[1-9][0-9]{0,19}$`,
    ),
  ],
};

type Context = {
  params: Promise<{ path: string[] }>;
};

async function forward(
  request: NextRequest,
  context: Context,
) {
  const path = (await context.params).path.join("/");
  const method = request.method;

  if (!allowed[method]?.some((pattern) => pattern.test(path))) {
    return authResponse(
      { message: "Outlet endpoint unavailable." },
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

    if (session.status === 401 || session.status === 403) {
      clearSession(request, response);
    }

    return response;
  }

  if (
    session.user.must_change_password ||
    !session.user.capabilities.module01.view_outlets
  ) {
    return authResponse(
      { message: "Outlet access denied." },
      403,
    );
  }

  let body: string | undefined;

  if (["POST", "PATCH", "PUT"].includes(method)) {
    try {
      const raw = await request.text();

      if (new TextEncoder().encode(raw).length > 32768) {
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
        { message: "Invalid outlet request." },
        422,
      );
    }
  }

  const params = new URLSearchParams();

  for (const key of [
    "search",
    "status",
    "type",
    "page",
    "per_page",
  ]) {
    const value = request.nextUrl.searchParams.get(key);

    if (value !== null && value.length <= 150) {
      params.set(key, value);
    }
  }

  try {
    const response = await backendRequest(
      `/${path}${params.size ? `?${params}` : ""}`,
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
        { message: "Outlet service temporarily unavailable." },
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
                ? "Outlet resource unavailable."
                : payload?.message ?? "Outlet request failed.",
          errors: response.status === 422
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
        { message: "Invalid outlet response." },
        502,
      );
    }

    return authResponse(payload, response.status);
  } catch {
    return authResponse(
      { message: "Outlet service temporarily unavailable." },
      503,
    );
  }
}

export {
  forward as GET,
  forward as POST,
  forward as PATCH,
  forward as PUT,
  forward as DELETE,
};

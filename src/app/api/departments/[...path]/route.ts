import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";

import {
  authResponse,
  backendRequest,
  clearSession,
  noStore,
  validOrigin,
} from "@/lib/server-api";

const ulid = "[0-7][0-9A-HJKMNP-TV-Z]{25}";
const numeric = "[1-9][0-9]{0,19}";
const root = `hotels/${ulid}/departments`;

const routes: Record<string, RegExp[]> = {
  GET: [
    new RegExp(`^hotels/${ulid}/department-workspace$`, "i"),
    /^department-templates$/,
    new RegExp(`^${root}$`, "i"),
    new RegExp(`^${root}/${ulid}$`, "i"),
    new RegExp(`^${root}/${ulid}/(members|managers)$`, "i"),
  ],
  POST: [
    new RegExp(`^${root}$`, "i"),
    new RegExp(`^${root}/initialize$`, "i"),
    new RegExp(`^${root}/${ulid}/(members|managers)$`, "i"),
  ],
  PATCH: [
    new RegExp(`^${root}/${ulid}(/(activate|deactivate))?$`, "i"),
  ],
  DELETE: [
    new RegExp(`^${root}/${ulid}$`, "i"),
    new RegExp(`^${root}/${ulid}/(members|managers)/${numeric}$`, "i"),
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

  if (!routes[method]?.some((pattern) => pattern.test(path))) {
    return authResponse(
      { message: "Endpoint unavailable." },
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
    !session.user.capabilities.module01.view_departments
  ) {
    return authResponse({ message: "Access denied." }, 403);
  }

  let body: string | undefined;

  if (method === "POST" || method === "PATCH") {
    const raw = await request.text();

    if (raw) {
      if (new TextEncoder().encode(raw).length > 32768) {
        return authResponse(
          { message: "Request is too large." },
          413,
        );
      }

      try {
        const parsed = JSON.parse(raw);

        if (
          !parsed ||
          typeof parsed !== "object" ||
          Array.isArray(parsed)
        ) {
          throw new Error("Invalid body");
        }

        body = JSON.stringify(parsed);
      } catch {
        return authResponse(
          { message: "Invalid request data." },
          422,
        );
      }
    }
  }

  const params = new URLSearchParams();

  for (const key of [
    "search",
    "status",
    "page",
    "per_page",
    "department",
    "employee_search",
    "employee_page",
    "member_page",
    "manager_page",
  ]) {
    const value = request.nextUrl.searchParams.get(key);

    if (value !== null && value.length <= 100) {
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
        { message: "Department service is temporarily unavailable." },
        503,
      );
    }

    const result = await response.json().catch(() => null);

    if (!response.ok) {
      const failure = authResponse(
        {
          message:
            response.status === 403
              ? "You are not authorized to perform this action."
              : response.status === 404
                ? "This department is unavailable."
                : result?.message ?? "The request failed.",
          errors: result?.errors,
        },
        response.status,
        response,
      );

      if (response.status === 401) {
        clearSession(request, failure);
      }

      return failure;
    }

    if (!result) {
      return authResponse(
        { message: "Invalid department service response." },
        502,
      );
    }

    return authResponse(result, response.status);
  } catch {
    return authResponse(
      { message: "Department service is temporarily unavailable." },
      503,
    );
  }
}

export {
  forward as GET,
  forward as POST,
  forward as PATCH,
  forward as DELETE,
};

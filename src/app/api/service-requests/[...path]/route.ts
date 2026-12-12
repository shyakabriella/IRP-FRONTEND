import { type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import {
  authResponse,
  backendRequest,
  validOrigin,
} from "@/lib/server-api";

const ulid = "[0-7][0-9A-HJKMNP-TV-Z]{25}";
const hotel = `hotels/${ulid}`;
const outlet = `${hotel}/outlets/${ulid}`;
const requests = `${outlet}/service-requests`;
const record = `${requests}/${ulid}`;

const allowed: Record<string, RegExp[]> = {
  GET: [
    new RegExp(`^${hotel}/service-request-workspace/outlets$`, "i"),
    new RegExp(`^${outlet}/service-request-workspace/(options|statistics)$`, "i"),
    new RegExp(`^${requests}$`, "i"),
    new RegExp(`^${record}(/history)?$`, "i"),
  ],
  PATCH: [
    new RegExp(`^${record}/(status|priority)$`, "i"),
  ],
  POST: [
    new RegExp(`^${record}/escalate$`, "i"),
  ],
};

type Context = {
  params: Promise<{ path: string[] }>;
};

async function forward(
  request: NextRequest,
  context: Context,
) {
  const { path: parts } = await context.params;

  const path = parts.join("/");
  const method = request.method;

  if (!allowed[method]?.some((rule) => rule.test(path))) {
    return authResponse(
      { message: "Service request endpoint unavailable." },
      404,
    );
  }

  if (method !== "GET" && !validOrigin(request)) {
    return authResponse({ message: "Invalid origin." }, 403);
  }

  const session = await getSession();

  if (!session.user || !session.token) {
    return authResponse(
      { message: "Authentication required." },
      401,
    );
  }

  if (
    session.user.must_change_password ||
    !session.user.capabilities.module01.view_service_requests
  ) {
    return authResponse(
      { message: "Service request access denied." },
      403,
    );
  }

  const params = new URLSearchParams();

  for (const key of [
    "page",
    "per_page",
    "status",
    "request_type",
    "priority",
    "table",
  ]) {
    const value = request.nextUrl.searchParams.get(key);

    if (value !== null && value.length <= 100) {
      params.set(key, value);
    }
  }

  let body: string | undefined;

  if (method !== "GET") {
    const raw = await request.text();

    if (new TextEncoder().encode(raw).length > 16384) {
      return authResponse(
        { message: "Request is too large." },
        413,
      );
    }

    try {
      const data = JSON.parse(raw);

      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("Invalid body");
      }

      body = JSON.stringify(data);
    } catch {
      return authResponse(
        { message: "Invalid request body." },
        422,
      );
    }
  }

  try {
    const upstream = await backendRequest(
      `/${path}${params.size ? `?${params}` : ""}`,
      { method, body },
      session.token,
    );

    const result = await upstream.json().catch(() => null);

    if (!upstream.ok) {
      if (upstream.status >= 500) {
        return authResponse(
          { message: "Service request service unavailable." },
          502,
        );
      }

      return authResponse({
        message: result?.message ?? "Request failed.",
        ...(upstream.status === 422
          ? { errors: result?.errors }
          : {}),
      }, upstream.status);
    }

    if (result && typeof result === "object") {
      for (const key of [
        "links",
        "first_page_url",
        "last_page_url",
        "next_page_url",
        "prev_page_url",
        "path",
      ]) {
        delete result[key];
      }

      if (result.meta) {
        delete result.meta.links;
        delete result.meta.path;
      }
    }

    return authResponse(result, upstream.status);
  } catch {
    return authResponse(
      { message: "Unable to connect to service requests." },
      503,
    );
  }
}

export const GET = forward;
export const PATCH = forward;
export const POST = forward;

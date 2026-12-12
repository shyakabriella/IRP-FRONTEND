import { NextRequest, NextResponse } from "next/server";
import {
  backendRequest,
  validOrigin,
} from "@/lib/server-api";
import { getSession } from "@/lib/auth";

type Context = {
  params: Promise<{ path: string[] }>;
};

const ulid = "[0-9A-HJKMNP-TV-Z]{26}";

const allowed: Record<string, RegExp[]> = {
  GET: [
    /^platform\/businesses$/,
    /^platform\/dashboard$/,
    new RegExp(`^platform/businesses/${ulid}/invitation$`, "i"),
    new RegExp(`^platform/businesses/${ulid}/modules$`, "i"),
    /^business-workspace\/context$/,
    new RegExp(`^business-workspace/${ulid}/profile$`, "i"),
    new RegExp(`^business-workspace/${ulid}/branding/(logo|cover)$`, "i"),
    new RegExp(`^business-workspace/${ulid}/dashboard$`, "i"),
  ],
  POST: [
    /^platform\/businesses$/,
    new RegExp(`^platform/businesses/${ulid}/invitation/resend$`, "i"),
    new RegExp(`^business-workspace/${ulid}/branding/(logo|cover)$`, "i"),
    new RegExp(`^business-workspace/${ulid}/complete$`, "i"),
  ],
  PATCH: [
    new RegExp(`^platform/businesses/${ulid}/modules$`, "i"),
    new RegExp(`^business-workspace/${ulid}/profile$`, "i"),
  ],
};

const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

function error(message: string, status: number) {
  return NextResponse.json({ message }, { status, headers });
}

async function handler(request: NextRequest, context: Context) {
  const { path } = await context.params;
  const endpoint = path.join("/");
  const method = request.method;

  if (!allowed[method]?.some((rule) => rule.test(endpoint))) {
    return error("Endpoint unavailable.", 404);
  }

  const session = await getSession();

  if (!session.user || !session.token) {
    return error("Authentication required.", 401);
  }

  if (session.user.must_change_password) {
    return error("Change your password first.", 403);
  }

  if (
    endpoint.startsWith("platform/") &&
    session.user.workspace?.type !== "platform"
  ) {
    return error("Platform access required.", 403);
  }

  if (method !== "GET" && !validOrigin(request)) {
    return error("Invalid request origin.", 403);
  }

  const options: RequestInit = { method };

  if (method !== "GET") {
    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      if (!endpoint.includes("/branding/")) {
        return error("Invalid upload endpoint.", 415);
      }

      const length = Number(request.headers.get("content-length") ?? 0);

      if (length > 6 * 1024 * 1024) {
        return error("Image is too large.", 413);
      }

      const body = await request.arrayBuffer();

      if (body.byteLength > 6 * 1024 * 1024) {
        return error("Image is too large.", 413);
      }

      options.body = body;
      options.headers = { "Content-Type": contentType };
    } else {
      const raw = await request.text();

      if (new TextEncoder().encode(raw).length > 65536) {
        return error("Request is too large.", 413);
      }

      try {
        const body = raw ? JSON.parse(raw) : {};
        options.body = JSON.stringify(body);
      } catch {
        return error("Invalid JSON.", 400);
      }

      options.headers = { "Content-Type": "application/json" };
    }
  }

  const query = new URLSearchParams();

  const page = request.nextUrl.searchParams.get("page");

  if (page && /^\d{1,6}$/.test(page) && Number(page) > 0) {
    query.set("page", page);
  }

  try {
    const response = await backendRequest(
      `/${endpoint}${query.size ? `?${query}` : ""}`,
      options,
      session.token,
    );

    if (response.status >= 500) {
      return error("Business service unavailable.", 503);
    }

    const contentType = response.headers.get("content-type") ?? "";

    if (
      response.ok &&
      method === "GET" &&
      endpoint.includes("/branding/")
    ) {
      const mime = contentType.split(";")[0];

      if (!["image/jpeg", "image/png", "image/webp"].includes(mime)) {
        return error("Invalid image response.", 502);
      }

      const image = await response.arrayBuffer();

      if (image.byteLength > 5 * 1024 * 1024) {
        return error("Image response too large.", 502);
      }

      return new NextResponse(image, {
        status: 200,
        headers: { ...headers, "Content-Type": mime },
      });
    }

    const body = await response.json();

    if (body && typeof body === "object") {
      delete body.first_page_url;
      delete body.last_page_url;
      delete body.next_page_url;
      delete body.prev_page_url;
      delete body.path;
      delete body.links;
    }

    return NextResponse.json(body, {
      status: response.status,
      headers,
    });
  } catch {
    return error("Unable to connect to business service.", 503);
  }
}

export const GET = handler;
export const POST = handler;
export const PATCH = handler;

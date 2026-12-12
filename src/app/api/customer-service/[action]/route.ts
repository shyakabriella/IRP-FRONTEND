import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import {
  backendRequest,
  validOrigin,
} from "@/lib/server-api";

const COOKIE = "irp_customer_session";

type Context = {
  params: Promise<{ action: string }>;
};

function respond(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

const endpoints: Record<string, {
  method: string;
  path: string;
  authenticated: boolean;
}> = {
  resolve: {
    method: "POST",
    path: "/public/qr/resolve",
    authenticated: false,
  },

  start: {
    method: "POST",
    path: "/public/customer-sessions",
    authenticated: false,
  },

  join: {
    method: "POST",
    path: "/public/customer-sessions/join",
    authenticated: false,
  },

  current: {
    method: "GET",
    path: "/customer/session",
    authenticated: true,
  },

  renew: {
    method: "POST",
    path: "/customer/session/renew",
    authenticated: true,
  },

  requests: {
    method: "GET",
    path: "/customer/service-requests",
    authenticated: true,
  },

  "create-request": {
    method: "POST",
    path: "/customer/service-requests",
    authenticated: true,
  },

  "withdraw-request": {
    method: "POST",
    path: "/customer/service-requests",
    authenticated: true,
  },

};

async function handle(
  request: NextRequest,
  context: Context,
) {
  const { action } = await context.params;

  if (!Object.hasOwn(endpoints, action)) {
    return respond({ message: "Endpoint unavailable." }, 404);
  }

  const endpoint = endpoints[action];

  if (endpoint.method !== request.method) {
    return respond({ message: "Method not allowed." }, 405);
  }

  if (
    request.method !== "GET" &&
    !validOrigin(request)
  ) {
    return respond({ message: "Invalid request origin." }, 403);
  }

  const credential = request.cookies.get(COOKIE)?.value;

  if (endpoint.authenticated && !credential) {
    return respond(
      { message: "No customer session found." },
      401,
    );
  }

  let body: string | undefined;

  let upstreamPath = endpoint.path;

  if (action === "requests") {
    const page = request.nextUrl.searchParams.get("page");

    if (page !== null) {
      if (!/^[1-9][0-9]{0,5}$/.test(page)) {
        return respond({ message: "Invalid page." }, 422);
      }

      upstreamPath += `?page=${page}`;
    }
  }


  if (request.method === "POST") {
    const raw = await request.text();

    if (new TextEncoder().encode(raw).length > 4096) {
      return respond({ message: "Request too large." }, 413);
    }

    let data: Record<string, unknown>;

    try {
      data = JSON.parse(raw || "{}");

      if (
        !data ||
        typeof data !== "object" ||
        Array.isArray(data)
      ) throw new Error();

    } catch {
      return respond({ message: "Invalid request." }, 422);
    }

    const payload: Record<string, unknown> = {};

    if (action === "resolve" || action === "start") {
      const token = action === "resolve"
        ? data.token
        : data.qr_token;

      if (
        typeof token !== "string" ||
        !/^[a-f0-9]{64}$/.test(token)
      ) {
        return respond(
          { message: "Invalid table QR code." },
          422,
        );
      }

      payload[action === "resolve" ? "token" : "qr_token"] =
        token;
    }

    if (action === "start") {
      if (
        typeof data.guest_count !== "number" ||
        !Number.isInteger(data.guest_count) ||
        data.guest_count < 1 ||
        data.guest_count > 100
      ) {
        return respond(
          { message: "Enter a valid number of guests." },
          422,
        );
      }

      payload.guest_count = data.guest_count;
    }

    if (action === "join") {
      if (
        typeof data.invitation_token !== "string" ||
        !/^csi_[a-f0-9]{64}$/.test(data.invitation_token)
      ) {
        return respond(
          { message: "Invalid customer invitation." },
          422,
        );
      }

      payload.invitation_token = data.invitation_token;
    }

    if (action === "start" || action === "join") {
      if (
        typeof data.display_name === "string" &&
        data.display_name.length <= 100
      ) {
        payload.display_name =
          data.display_name.trim() || null;
      }

      payload.device_name = "Customer web browser";
    }



    if (action === "create-request") {
      const types = [
        "call_waiter",
        "make_order",
        "request_payment",
        "request_cancellation",
      ];

      if (
        typeof data.request_type !== "string" ||
        !types.includes(data.request_type)
      ) {
        return respond({ message: "Invalid service request type." }, 422);
      }

      if (
        typeof data.idempotency_key !== "string" ||
        !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
          data.idempotency_key,
        )
      ) {
        return respond({ message: "Invalid request reference." }, 422);
      }

      if (
        data.customer_note != null &&
        (
          typeof data.customer_note !== "string" ||
          data.customer_note.length > 1000
        )
      ) {
        return respond({ message: "Invalid customer note." }, 422);
      }

      payload.request_type = data.request_type;
      payload.idempotency_key = data.idempotency_key;
      payload.customer_note =
        typeof data.customer_note === "string"
          ? data.customer_note.trim() || null
          : null;
    }

    if (action === "withdraw-request") {
      if (
        typeof data.public_id !== "string" ||
        !/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/i.test(data.public_id)
      ) {
        return respond({ message: "Invalid request reference." }, 422);
      }

      upstreamPath =
        `/customer/service-requests/${data.public_id}/withdraw`;

      if (
        data.reason != null &&
        (
          typeof data.reason !== "string" ||
          data.reason.length > 1000
        )
      ) {
        return respond({ message: "Invalid withdrawal reason." }, 422);
      }

      payload.reason =
        typeof data.reason === "string"
          ? data.reason.trim() || null
          : null;
    }

    body = JSON.stringify(payload);
  }

  try {
    const upstream = await backendRequest(
      upstreamPath,
      {
        method: endpoint.method,
        body,
      },
      endpoint.authenticated ? credential : undefined,
    );

    const result = await upstream.json().catch(() => null);

    if (!upstream.ok) {
      const status =
        upstream.status >= 500 ? 503 : upstream.status;

      const errors = status === 422 && result?.errors
        ? Object.values(result.errors).flat()
            .filter((item) => typeof item === "string")
        : [];

      const messages: Record<number, string> = {
        401: "Customer session unavailable or expired.",
        403: "Restaurant service is unavailable.",
        404: "QR code or invitation is no longer valid.",
        429: "Too many requests. Please try again shortly.",
      };

      return respond({
        message:
          errors.join(" ") ||
          messages[status] ||
          "Unable to complete this request.",
      }, status);
    }

    if (!result || typeof result !== "object") {
      return respond(
        { message: "Invalid service response." },
        502,
      );
    }

    if (
      action === "start" ||
      action === "join" ||
      action === "renew"
    ) {
      const data = result.data;

      if (
        !data ||
        typeof data.access_token !== "string" ||
        data.access_token.length > 256 ||
        typeof data.expires_at !== "string"
      ) {
        return respond(
          { message: "Invalid customer credential." },
          502,
        );
      }

      const expires = new Date(data.expires_at);

      if (
        Number.isNaN(expires.getTime()) ||
        expires.getTime() <= Date.now()
      ) {
        return respond(
          { message: "Invalid customer session expiration." },
          502,
        );
      }

      const response = respond({
        success: true,
        data: {
          session: data.session,
          participant_public_id: data.participant_public_id,
          expires_at: data.expires_at,
        },
      }, upstream.status);

      response.cookies.set(COOKIE, data.access_token, {
        httpOnly: true,
        secure:
          process.env.NODE_ENV === "production" ||
          request.nextUrl.protocol === "https:",
        sameSite: "strict",
        path: "/api/customer-service",
        expires,
      });

      return response;
    }



    if (action === "requests") {
      delete result.links;
      delete result.path;
      delete result.first_page_url;
      delete result.last_page_url;
      delete result.next_page_url;
      delete result.prev_page_url;

      if (result.meta) {
        delete result.meta.links;
        delete result.meta.path;
      }
    }

    return respond(result, upstream.status);

  } catch {
    return respond(
      { message: "Unable to connect to restaurant services." },
      503,
    );
  }
}

export const GET = handle;
export const POST = handle;

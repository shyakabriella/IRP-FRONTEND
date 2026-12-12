import "server-only";

import type { NextRequest } from "next/server";

import {
  authResponse,
  backendRequest,
  clearSession,
  validOrigin,
} from "@/lib/server-api";

import { getSession } from "@/lib/auth";
import type { UserAccount } from "@/types/user-account";

const accountId = /^[1-9][0-9]{0,19}$/;

const validationFields = new Set([
  "name",
  "email",
  "password",
  "password_confirmation",
  "search",
  "status",
  "page",
  "per_page",
]);

function readAccount(value: unknown): UserAccount | null {
  if (!value || typeof value !== "object") return null;

  const row = value as Record<string, unknown>;

  if (
    typeof row.id !== "number" ||
    !Number.isSafeInteger(row.id) ||
    row.id < 1 ||
    typeof row.name !== "string" ||
    typeof row.email !== "string" ||
    !["active", "suspended"].includes(String(row.status)) ||
    typeof row.is_platform_account !== "boolean" ||
    typeof row.must_change_password !== "boolean"
  ) {
    return null;
  }

  const date = (field: string) =>
    typeof row[field] === "string" ? row[field] : null;

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    status: row.status as UserAccount["status"],
    is_platform_account: row.is_platform_account,
    must_change_password: row.must_change_password,
    email_verified_at: date("email_verified_at"),
    last_login_at: date("last_login_at"),
    created_at: date("created_at"),
  };
}

function validationErrors(value: unknown) {
  const errors: Record<string, string[]> = {};

  if (!value || typeof value !== "object") return errors;

  for (const [field, messages] of Object.entries(value)) {
    if (!validationFields.has(field)) continue;

    if (field === "password" || field === "password_confirmation") {
      errors[field] = [
        "Check the password requirements and confirmation.",
      ];
      continue;
    }

    if (Array.isArray(messages)) {
      errors[field] = messages
        .filter(
          (message): message is string =>
            typeof message === "string",
        )
        .map((message) => message.slice(0, 300))
        .slice(0, 3);
    }
  }

  return errors;
}

export async function userManagementRequest(
  request: NextRequest,
  parts: string[] = [],
) {
  const method = request.method;
  const root = parts.length === 0;
  const profile =
    parts.length === 1 && accountId.test(parts[0]);

  const lifecycle =
    parts.length === 2 &&
    accountId.test(parts[0]) &&
    ["activate", "suspend"].includes(parts[1]);

  const allowed =
    (method === "GET" && (root || profile)) ||
    (method === "POST" && root) ||
    (method === "PATCH" && (profile || lifecycle));

  if (!allowed) {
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
      { message: "Your session could not be verified." },
      session.status,
    );

    if (session.status === 401 || session.status === 403) {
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

  const query = new URLSearchParams();

  if (root && method === "GET") {
    for (const key of ["search", "status", "page", "per_page"]) {
      const value = request.nextUrl.searchParams.get(key);

      if (value !== null && value.length <= 100) {
        query.set(key, value);
      }
    }
  }

  let body: Record<string, string> | undefined;

  if (method === "POST" || (method === "PATCH" && profile)) {
    let raw: unknown;

    try {
      const text = await request.text();

      if (new TextEncoder().encode(text).length > 8192) {
        return authResponse(
          { message: "Request is too large." },
          413,
        );
      }

      raw = JSON.parse(text);
    } catch {
      return authResponse(
        { message: "Invalid request data." },
        422,
      );
    }

    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return authResponse(
        { message: "Invalid request data." },
        422,
      );
    }

    const values = raw as Record<string, unknown>;

    const accepted =
      method === "POST"
        ? ["name", "email", "password", "password_confirmation"]
        : ["name"];

    if (Object.keys(values).some((key) => !accepted.includes(key))) {
      return authResponse(
        { message: "Unsupported account fields." },
        422,
      );
    }

    body = {};

    for (const field of accepted) {
      const value = values[field];

      if (typeof value !== "string" || value.length > 255) {
        return authResponse(
          { message: "Check the required account fields." },
          422,
        );
      }

      body[field] = value;
    }

    if (body.name) body.name = body.name.trim();

    if (body.email) {
      body.email = body.email.trim().toLowerCase();
    }

    if (
      body.password &&
      new TextEncoder().encode(body.password).length > 72
    ) {
      return authResponse(
        { message: "Password must not exceed 72 bytes." },
        422,
      );
    }
  }

  const suffix = root ? "" : `/${parts.join("/")}`;
  const search = query.size ? `?${query.toString()}` : "";

  try {
    const upstream = await backendRequest(
      `/users${suffix}${search}`,
      {
        method,
        body: body ? JSON.stringify(body) : undefined,
      },
      session.token,
    );

    if (upstream.status >= 500) {
      return authResponse(
        { message: "User management is temporarily unavailable." },
        503,
      );
    }

    const payload = await upstream.json().catch(() => null);

    if (!upstream.ok) {
      const messages: Record<number, string> = {
        401: "Your session has expired.",
        403: "You are not authorized to perform this action.",
        404: "This account is unavailable.",
        409: "The account status has changed. Refresh and try again.",
        422: "Please check the account information.",
        429: "Too many requests. Try again shortly.",
      };

      const response = authResponse(
        {
          message:
            messages[upstream.status] ??
            "The account request failed.",
          errors: validationErrors(payload?.errors),
        },
        upstream.status,
        upstream,
      );

      if (upstream.status === 401) {
        clearSession(request, response);
      }

      return response;
    }

    if (!payload || typeof payload !== "object") {
      return authResponse(
        { message: "Unexpected account service response." },
        502,
      );
    }

    if (root && method === "GET") {
      if (!Array.isArray(payload.data) || !payload.meta) {
        return authResponse(
          { message: "Unexpected account directory response." },
          502,
        );
      }

      const rows = payload.data.map(readAccount);

      const meta = {
        current_page: payload.meta.current_page,
        last_page: payload.meta.last_page,
        per_page: payload.meta.per_page,
        total: payload.meta.total,
      };

      if (
        rows.some((row: UserAccount | null) => row === null) ||
        Object.values(meta).some(
          (value) =>
            typeof value !== "number" ||
            !Number.isSafeInteger(value) ||
            value < 0,
        ) ||
        meta.current_page < 1 ||
        meta.last_page < 1 ||
        meta.per_page < 1
      ) {
        return authResponse(
          { message: "Invalid account directory response." },
          502,
        );
      }

      return authResponse({
        data: rows,
        meta,
      });
    }

    const account = readAccount(payload.data);

    if (!account) {
      return authResponse(
        { message: "Invalid account response." },
        502,
      );
    }

    return authResponse(
      {
        data: account,
        message:
          method === "POST"
            ? "User account created."
            : method === "PATCH"
              ? "Account updated successfully."
              : undefined,
      },
      upstream.status,
    );
  } catch {
    return authResponse(
      { message: "User management is temporarily unavailable." },
      503,
    );
  }
}

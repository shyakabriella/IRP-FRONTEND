import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { authResponse, backendRequest, clearSession, noStore, validOrigin } from "@/lib/server-api";
import { workspacePages } from "@/lib/workspace-access";

const ulid = "[0-7][0-9A-HJKMNP-TV-Z]{25}";
const permissions = {
  GET: [
    /^(organizations|hotels|roles|permissions|auth\/hotels)$/,
    new RegExp(`^(organizations|hotels|roles)/${ulid}$`, "i"),
    new RegExp(`^(organizations|hotels)/${ulid}/members$|^hotels/${ulid}/settings$`, "i"),
  ],
  POST: [
    /^(organizations|hotels)$/,
    new RegExp(`^(organizations|hotels)/${ulid}/members$|^hotels/${ulid}/roles$|^auth/hotels/${ulid}/select$`, "i"),
  ],
  PATCH: [
    new RegExp(`^(organizations|hotels)/${ulid}(/(activate|suspend))?$`, "i"),
    new RegExp(`^hotels/${ulid}/(restore|settings|roles/${ulid})$`, "i"),
    new RegExp(`^(organizations|hotels)/${ulid}/members/${ulid}$`, "i"),
  ],
  DELETE: [
    new RegExp(`^hotels/${ulid}$|^(organizations|hotels)/${ulid}/members/${ulid}$`, "i"),
  ],
};

type Context = { params: Promise<{ path: string[] }> };

async function forward(request: NextRequest, { params }: Context) {
  const parts = (await params).path;
  const path = parts.join("/");
  const method = request.method as keyof typeof permissions;
  if (parts.some((part) => !/^[a-z0-9]+$/i.test(part)) ||
      !permissions[method]?.some((pattern) => pattern.test(path))) {
    return authResponse({ message: "Endpoint unavailable." }, 404);
  }
  if (method !== "GET" && !validOrigin(request)) return authResponse({ message: "Invalid request origin." }, 403);

  const session = await getSession();
  if (!session.user || !session.token) {
    const response = authResponse({ message: "Your session could not be verified." }, session.status);
    if (session.status === 401 || session.status === 403) clearSession(request, response);
    return response;
  }

  const scope = request.nextUrl.searchParams;
  const root = parts[0];
  const caps = session.user.capabilities.module01;
  const isScopedCatalog = ["roles", "permissions"].includes(root) && (scope.has("organization") || scope.has("hotel"));
  const creating = method === "POST" && parts.length === 1;
  const allowed = root === "auth" || isScopedCatalog || workspacePages(session.user).includes(`/${root}`);
  if (session.user.must_change_password || !allowed ||
      (creating && !(root === "hotels" ? caps.create_hotels : caps.create_organizations))) {
    return authResponse({ message: "Access denied." }, 403);
  }

  try {
    const body = method === "POST" || method === "PATCH" ? await request.text() : "";
    const upstream = await backendRequest(`/${path}${request.nextUrl.search}`, {
      method,
      body: body || undefined,
    }, session.token);
    if (upstream.status === 204) return new NextResponse(null, { status: 204, headers: noStore });
    if (upstream.status >= 500) return authResponse({ message: "Module 01 is temporarily unavailable." }, 503);
    const payload = await upstream.json().catch(() => null);
    if (!payload) return authResponse({ message: "Unexpected API response." }, 502);

    if (root === "auth" && method === "POST" && upstream.ok) {
      // Laravel updates the current token in place. Expose only the documented context.
      const { hotel, roles, permissions, membership } = payload.data;
      return authResponse({ data: { hotel, roles, permissions, membership } });
    }

    if (!upstream.ok) {
      const response = authResponse({ message: payload.message, errors: payload.errors }, upstream.status, upstream);
      if (upstream.status === 401) clearSession(request, response);
      return response;
    }

    return authResponse({
      data: payload.data,
      meta: payload.meta && {
        current_page: payload.meta.current_page,
        last_page: payload.meta.last_page,
        total: payload.meta.total,
      },
      selected_hotel: payload.selected_hotel,
      capabilities: root === "roles" && payload.capabilities
        ? {
            can_create: payload.capabilities.can_create === true,
            assignable_permissions: Array.isArray(
              payload.capabilities.assignable_permissions
            )
              ? payload.capabilities.assignable_permissions.filter(
                  (value: unknown) => typeof value === "string"
                )
              : [],
          }
        : undefined,
    }, upstream.status);
  } catch {
    return authResponse({ message: "Module 01 is temporarily unavailable." }, 503);
  }
}

export { forward as GET, forward as POST, forward as PATCH, forward as DELETE };

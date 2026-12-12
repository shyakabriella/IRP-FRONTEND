import { connection } from "next/server";
import "server-only";

import { cache } from "react";
import { workspacePages } from "@/lib/workspace-access";
import { redirect } from "next/navigation";
import { backendRequest, getSessionToken } from "@/lib/server-api";
import { module01Flags, type AuthUser, type Module01Capabilities } from "@/types/auth";


function readBusinessWorkspace(value: unknown) {
  if (!value || typeof value !== "object") return undefined;

  const workspace = (value as Record<string, unknown>).workspace;

  if (!workspace || typeof workspace !== "object") return undefined;

  const data = workspace as Record<string, unknown>;

  if (
    !["platform", "business", "restricted"].includes(String(data.type)) ||
    typeof data.requires_onboarding !== "boolean" ||
    typeof data.requires_password_change !== "boolean" ||
    typeof data.next_action !== "string" ||
    !Array.isArray(data.businesses) ||
    !Array.isArray(data.pending_businesses)
  ) return undefined;

  return data as unknown as import("@/types/business").BusinessWorkspace;
}

export function readUser(value: unknown): AuthUser | null {
  if (!value || typeof value !== "object") return null;
  const { id, name, email, status, must_change_password } = value as Record<string, unknown>;
  if (typeof id !== "number" || typeof name !== "string" || (typeof email !== "string" || !email) ||
      status !== "active" || typeof must_change_password !== "boolean") return null;
  const capabilities = (value as { capabilities?: { module01?: Record<string, unknown> } }).capabilities?.module01;
  const module01 = Object.fromEntries(module01Flags.map((flag) => [
    flag, capabilities?.[flag] === true,
  ])) as Module01Capabilities;
  return { id, name, email, status, must_change_password, capabilities: { module01 }, workspace: readBusinessWorkspace(value) };
}

export async function verifySession(token?: string) {
  if (!token) return { status: 401 } as const;

  try {
    const response = await backendRequest("/auth/me", {}, token);
    if (response.status === 401 || response.status === 403) return { status: response.status };
    if (!response.ok) return { status: 503 } as const;
    const payload = await response.json();
    const user = readUser(payload.data);

    if (process.env.NODE_ENV === "development") {
      console.info("[IRP_AUTH_RESPONSE]", {
        backendOrigin: new URL(response.url).origin,
        rawCapabilities: payload.data?.capabilities?.module01,
        parsedCapabilities: user?.capabilities.module01,
        mustChangePassword: user?.must_change_password,
      });
    }
    return user ? { status: 200, user } as const : { status: 502 } as const;
  } catch {
    return { status: 503 } as const;
  }
}

export const getSession = cache(async () => {
  const token = await getSessionToken();
  return { token, ...await verifySession(token) };
});

export async function requireUser(allowPasswordChange = false) {
  const session = await getSession();
  if (!session.user || !session.token) redirect("/login");
  if (session.user.must_change_password && !allowPasswordChange) redirect("/change-password");
  return { user: session.user, token: session.token };
}


export async function requireWorkspacePage(path: string) {
  await connection();

  const session = await requireUser();
  if (!workspacePages(session.user).includes(path)) redirect("/dashboard");
  return session.user.capabilities.module01;
}

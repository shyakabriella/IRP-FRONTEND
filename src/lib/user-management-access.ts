import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { backendRequest } from "@/lib/server-api";
import { requireUser } from "@/lib/auth";
import { workspacePages } from "@/lib/workspace-access";
import { canAccessSettings } from "@/lib/settings-access";

export const canManageUsers = cache(
  async (token: string): Promise<boolean> => {
    try {
      const response = await backendRequest(
        "/users?per_page=1",
        {},
        token,
      );

      if (!response.ok) return false;

      const body = await response.json();

      return (
        Array.isArray(body?.data) &&
        typeof body?.meta?.total === "number"
      );
    } catch {
      return false;
    }
  },
);

export async function authorizedWorkspacePages() {
  const { user, token } = await requireUser();

  const pages = workspacePages(user);

  const [usersAllowed, settingsAllowed] = await Promise.all([
    canManageUsers(token),
    canAccessSettings(token),
  ]);

  if (usersAllowed) pages.push("/users");
  if (settingsAllowed) pages.push("/settings");

  return pages;
}

export async function requireUserManagement() {
  const session = await requireUser();

  if (!(await canManageUsers(session.token))) {
    redirect("/dashboard");
  }

  return session;
}

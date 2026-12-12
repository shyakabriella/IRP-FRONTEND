import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { backendRequest } from "@/lib/server-api";

const ulid = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/i;

export const canAccessSettings = cache(
  async (token: string): Promise<boolean> => {
    try {
      const response = await backendRequest(
        "/configuration/defaults",
        {},
        token,
      );

      if (response.ok) return true;

      // Some tenant roles may view specific settings
      // categories without access to global defaults.
      const hotels = await backendRequest(
        "/auth/hotels",
        {},
        token,
      );

      if (!hotels.ok) return false;

      const payload = await hotels.json();

      const selected = payload?.selected_hotel;

      if (
        typeof selected !== "string" ||
        !ulid.test(selected)
      ) {
        return false;
      }

      const categories = await backendRequest(
        `/hotels/${selected}/configuration/categories`,
        {},
        token,
      );

      if (!categories.ok) return false;

      const result = await categories.json();

      return (
        Array.isArray(result?.data) &&
        result.data.length > 0
      );
    } catch {
      return false;
    }
  },
);

export async function requireSettingsAccess() {
  const session = await requireUser();

  if (!(await canAccessSettings(session.token))) {
    redirect("/dashboard");
  }

  return session;
}

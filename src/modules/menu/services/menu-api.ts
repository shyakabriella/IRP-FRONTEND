"use client";

import routes from "@/modules/menu/routes.json";
import type { MenuPage } from "@/types/menu";

export function menuEndpoint(
  controller: string,
  action: string,
  parameters: Record<string, string>,
  method: string = "GET",
) {
  const route = routes.find((entry) =>
    entry.controller === controller &&
    entry.action === action &&
    entry.methods.includes(method)
  );

  if (!route) {
    throw new Error(`Menu operation unavailable: ${action}`);
  }

  return route.path.replace(
    /\{([a-zA-Z_]+)\}/g,
    (_, key: string) => {
      const value = parameters[key];

      if (!value) {
        throw new Error(`Missing menu parameter: ${key}`);
      }

      return encodeURIComponent(value);
    },
  );
}

export async function menuRequest<T>(
  path: string,
  method = "GET",
  data?: object | FormData,
  signal?: AbortSignal,
): Promise<T> {
  const multipart = data instanceof FormData;

  const response = await fetch(`/api/menu/${path}`, {
    method,
    signal,
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(data && !multipart
        ? { "Content-Type": "application/json" }
        : {}),
    },
    body: data
      ? multipart
        ? data
        : JSON.stringify(data)
      : undefined,
  });

  if (response.status === 401) {
    window.location.replace(
      new URL("/login", window.location.origin).href,
    );

    throw new Error("Your session has expired.");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const errors = result?.errors
      ? Object.values(result.errors).flat()
          .filter((item) => typeof item === "string")
      : [];

    throw new Error(
      errors.join(" ") ||
      result?.message ||
      "Unable to complete menu operation.",
    );
  }

  return result as T;
}

export function menuPage<T>(value: unknown): MenuPage<T> {
  if (Array.isArray(value)) {
    return {
      data: value as T[],
      current_page: 1,
      last_page: 1,
      total: value.length,
    };
  }

  if (!value || typeof value !== "object") {
    return {
      data: [],
      current_page: 1,
      last_page: 1,
      total: 0,
    };
  }

  const result = value as Record<string, unknown>;

  if (
    result.data &&
    typeof result.data === "object" &&
    !Array.isArray(result.data)
  ) {
    return menuPage<T>(result.data);
  }

  const meta = (
    result.meta ?? result
  ) as Record<string, unknown>;

  const data = Array.isArray(result.data)
    ? result.data as T[]
    : [];

  return {
    data,
    current_page: Number(meta.current_page ?? 1),
    last_page: Number(meta.last_page ?? 1),
    total: Number(meta.total ?? data.length),
  };
}

export function generateMenuCode(prefix: string) {
  return prefix + "-" +
    crypto.randomUUID()
      .replaceAll("-", "")
      .slice(0, 20)
      .toUpperCase();
}

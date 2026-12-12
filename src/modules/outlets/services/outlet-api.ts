import type { Page } from "@/types/outlets";

export async function outletRequest<T>(
  path: string,
  method = "GET",
  body?: object,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(`/api/outlets/${path}`, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    signal,
    headers: body
      ? { "Content-Type": "application/json" }
      : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (response.status === 401) {
    window.location.replace("/login");
    throw new Error("Your session has expired.");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const errors = payload?.errors
      ? Object.values(payload.errors).flat().filter(
          (item): item is string => typeof item === "string",
        )
      : [];

    throw new Error(
      errors.join(" ") ||
      payload?.message ||
      "Outlet request failed.",
    );
  }

  return payload as T;
}

export async function outletPage<T>(
  path: string,
  signal?: AbortSignal,
): Promise<Page<T>> {
  const result = await outletRequest<{
    data: T[] | {
      data: T[];
      current_page: number;
      last_page: number;
      total: number;
    };
    meta?: Page<T>["meta"];
  }>(path, "GET", undefined, signal);

  // OutletResource uses Laravel resource pagination.
  if (Array.isArray(result.data) && result.meta) {
    return {
      data: result.data,
      meta: result.meta,
    };
  }

  // Areas, stations and members use nested pagination.
  if (
    !Array.isArray(result.data) &&
    Array.isArray(result.data?.data)
  ) {
    return {
      data: result.data.data,
      meta: {
        current_page: result.data.current_page,
        last_page: result.data.last_page,
        total: result.data.total,
      },
    };
  }

  throw new Error("Invalid outlet pagination response.");
}

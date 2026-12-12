"use client";

export async function sessionRequest<T>(
  path: string,
  method: "GET" | "POST" | "DELETE" = "GET",
  data?: object,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(
    `/api/customer-sessions/${path}`,
    {
      method,
      credentials: "same-origin",
      cache: "no-store",
      signal,
      headers: {
        Accept: "application/json",
        ...(method !== "GET"
          ? { "Content-Type": "application/json" }
          : {}),
      },
      body: method !== "GET"
        ? JSON.stringify(data ?? {})
        : undefined,
    },
  );

  if (response.status === 401) {
    window.location.replace(
      new URL("/login", window.location.origin).href,
    );

    throw new Error("Your session has expired.");
  }

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const errors = result?.errors
      ? Object.values(result.errors)
          .flat()
          .filter(
            (value): value is string =>
              typeof value === "string",
          )
      : [];

    throw new Error(
      errors.join(" ") ||
      result?.message ||
      "Unable to complete the operation.",
    );
  }

  return result as T;
}

export class BusinessApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors?: Record<string, string[]>,
  ) {
    super(message);
  }
}

export async function businessRequest<T>(
  path: string,
  method: "GET" | "POST" | "PATCH" = "GET",
  data?: unknown,
): Promise<T> {
  const multipart = data instanceof FormData;

  const response = await fetch(`/api/business/${path}`, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(method !== "GET" && !multipart
        ? { "Content-Type": "application/json" }
        : {}),
    },
    body: method === "GET"
      ? undefined
      : multipart
        ? data
        : JSON.stringify(data ?? {}),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new BusinessApiError(
      result.message ?? "Request failed.",
      response.status,
      result.errors,
    );
  }

  return result as T;
}

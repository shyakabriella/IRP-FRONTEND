import type {
  TablePage,
  OutletTable,
} from "@/types/tables";

export async function tableRequest<T>(
  path: string,
  method = "GET",
  body?: object,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(`/api/tables/${path}`, {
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
      ? Object.values(payload.errors)
          .flat()
          .filter(
            (item): item is string =>
              typeof item === "string",
          )
      : [];

    throw new Error(
      errors.join(" ") ||
      payload?.message ||
      "Table request failed.",
    );
  }

  if (!payload || typeof payload !== "object") {
    throw new Error("Invalid table response.");
  }

  return payload as T;
}

export async function tablePage<T>(
  path: string,
  signal?: AbortSignal,
): Promise<TablePage<T>> {
  const result = await tableRequest<{
    data: T[] | {
      data: T[];
      current_page: number;
      last_page: number;
      total: number;
    };
    meta?: TablePage<T>["meta"];
  }>(path, "GET", undefined, signal);

  if (Array.isArray(result.data)) {
    return {
      data: result.data,
      meta: result.meta ?? {
        current_page: 1,
        last_page: 1,
        total: result.data.length,
      },
    };
  }

  if (
    result.data &&
    Array.isArray(result.data.data)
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

  throw new Error("Invalid pagination response.");
}

export function tableName(row: OutletTable) {
  return String(
    row.name ??
    row.table_number ??
    row.code ??
    row.public_id,
  );
}

export function tableCapacity(row: OutletTable) {
  return row.seating_capacity ?? row.capacity ?? null;
}

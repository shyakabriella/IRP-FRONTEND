"use client";
import { useEffect, useState } from "react";

export type Page<T> = { data: T[]; meta: { current_page: number; last_page: number; total: number }; selected_hotel?: string | null;
  capabilities?: {
    can_create: boolean;
    assignable_permissions: string[];
  };
};
export type RecordRow = { id: string; name: string; status: string; organization?: string; roles?: string[]; permissions?: string[] } & Record<string, unknown>;
export type Kind = "organizations" | "hotels";
export class ModuleError extends Error {
  constructor(message: string, public fields: Record<string, string[]> = {}) { super(message); }
}
export async function request<T>(path: string, method = "GET", data?: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/api/module01/${path}`, {
    method, cache: "no-store", signal,
    headers: data ? { "Content-Type": "application/json" } : undefined,
    body: data ? JSON.stringify(data) : undefined,
  });
  if (response.status === 401) window.location.replace("/login");
  if (response.status === 204) return undefined as T;
  const value = await response.json().catch(() => null);
  if (!response.ok) throw new ModuleError(response.status === 404 ? "This record is unavailable."
    : response.status === 429 ? "Too many requests. Try again shortly."
    : value?.message ?? "The request failed.", value?.errors);
  return value as T;
}

export function query(path: string, filters: Record<string, string | number>) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (value !== "") params.set(name, String(value));
  }
  return `${path}?${params}`;
}

export function useData<T>(path: string | null, revision = 0) {
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>({ key: "" });
  const key = `${path}:${revision}`;
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    request<T>(path, "GET", undefined, controller.signal).then(
      (data) => { if (!controller.signal.aborted) setResult({ key, data }); },
      (error) => { if (!controller.signal.aborted) setResult({ key, error: error.message }); },
    );
    return () => controller.abort();
  }, [path, key]);
  return result.key === key ? result : { key };
}

export const contextChanged = "irp:hotel-context-changed";

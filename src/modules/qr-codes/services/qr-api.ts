"use client";

export function qrUrl(path: string) {
  return `/api/qr-codes/${path}`;
}

export async function qrRequest<T>(
  path: string,
  method: "GET" | "POST" = "GET",
  data?: object,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(qrUrl(path), {
    method,
    credentials: "same-origin",
    cache: "no-store",
    signal,
    headers: {
      Accept: "application/json",
      ...(method === "POST"
        ? { "Content-Type": "application/json" }
        : {}),
    },
    body: method === "POST"
      ? JSON.stringify(data ?? {})
      : undefined,
  });

  if (response.status === 401) {
    window.location.replace(
      new URL("/login", window.location.origin).href,
    );

    throw new Error("Your session has expired.");
  }

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.message ?? "Unable to complete this QR operation.",
    );
  }

  return result as T;
}

export async function qrImage(
  path: string,
  signal?: AbortSignal,
): Promise<Blob> {
  const response = await fetch(
    qrUrl(`${path}/download`),
    {
      credentials: "same-origin",
      cache: "no-store",
      signal,
    },
  );

  if (response.status === 401) {
    window.location.replace(
      new URL("/login", window.location.origin).href,
    );
    throw new Error("Your session has expired.");
  }

  if (
    !response.ok ||
    !response.headers.get("content-type")?.includes("image/svg+xml")
  ) {
    throw new Error("Unable to retrieve the QR image.");
  }

  return response.blob();
}

export async function downloadQr(
  path: string,
  filename: string,
) {
  const image = await qrImage(path);

  const url = URL.createObjectURL(image);

  const link = document.createElement("a");

  link.href = url;

  link.download =
    filename.replace(/[^a-zA-Z0-9_-]/g, "-") + ".svg";

  document.body.appendChild(link);

  link.click();

  link.remove();

  window.setTimeout(
    () => URL.revokeObjectURL(url),
    1000,
  );
}

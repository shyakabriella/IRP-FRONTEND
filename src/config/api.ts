import "server-only";

export const backendUrl = (
  process.env.IRP_API_URL ?? "http://127.0.0.1:8000/api/v1"
).replace(/\/+$/, "");

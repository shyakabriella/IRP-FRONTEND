export const appConfig = {
  name: "ASHBHUB IRP",
  description: "Integrated Hotel and Restaurant Management Platform",
  version: "0.1.0",
  apiUrl:
    process.env.NEXT_PUBLIC_API_URL ??
    "http://127.0.0.1:8000/api/v1",
} as const;

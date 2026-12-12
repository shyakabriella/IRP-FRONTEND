import type { NextRequest } from "next/server";
import { userManagementRequest } from "@/lib/user-management-gateway";

type Context = {
  params: Promise<{ path: string[] }>;
};

async function forward(
  request: NextRequest,
  context: Context,
) {
  const { path } = await context.params;

  return userManagementRequest(request, path);
}

export { forward as GET, forward as PATCH };

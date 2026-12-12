import type { NextRequest } from "next/server";
import { accountRequest } from "@/lib/account-gateway";

export function GET(request: NextRequest) {
  return accountRequest(request, "login-history");
}

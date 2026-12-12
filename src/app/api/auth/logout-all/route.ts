import type { NextRequest } from "next/server";
import { accountRequest } from "@/lib/account-gateway";

export function POST(request: NextRequest) {
  return accountRequest(request, "logout-all");
}

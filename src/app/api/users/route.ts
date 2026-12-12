import type { NextRequest } from "next/server";
import { userManagementRequest } from "@/lib/user-management-gateway";

export function GET(request: NextRequest) {
  return userManagementRequest(request);
}

export function POST(request: NextRequest) {
  return userManagementRequest(request);
}

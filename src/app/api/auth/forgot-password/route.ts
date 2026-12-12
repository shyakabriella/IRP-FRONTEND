import type { NextRequest } from "next/server";
import { passwordRequest } from "@/lib/password-gateway";

export function POST(request: NextRequest) {
  return passwordRequest(request, "forgot-password");
}

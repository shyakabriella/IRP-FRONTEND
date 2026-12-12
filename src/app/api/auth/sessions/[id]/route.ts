import type { NextRequest } from "next/server";
import { accountRequest } from "@/lib/account-gateway";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return accountRequest(request, "revoke-session", id);
}

import "server-only";

import { backendRequest } from "@/lib/server-api";
import type { BusinessProfile } from "@/types/business";

export async function loadBusinessProfile(
  id: string,
  token: string,
): Promise<BusinessProfile | null> {
  if (!/^[0-9A-HJKMNP-TV-Z]{26}$/i.test(id)) {
    return null;
  }

  try {
    const response = await backendRequest(
      `/business-workspace/${id}/profile`,
      {},
      token,
    );

    if (!response.ok) return null;

    const body = await response.json();

    return body.data as BusinessProfile;
  } catch {
    return null;
  }
}

import type { BusinessWorkspace } from "@/types/business";

export interface AuthUser {
  workspace?: BusinessWorkspace;
  id: number;
  capabilities: { module01: Module01Capabilities };
  name: string;
  email: string;
  status: "active";
  must_change_password: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export const module01Flags = [
  "view_organizations", "create_organizations", "view_hotels", "create_hotels",
  "view_platform_roles", "view_platform_permissions", "view_departments", "view_outlets", "view_tables", "view_qr_codes", "view_customer_sessions", "view_menu", "view_service_requests",
] as const;

export type Module01Capabilities = Record<(typeof module01Flags)[number], boolean>;

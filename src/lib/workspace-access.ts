import { businessNavigationPages } from "@/lib/business-navigation";
import type { AuthUser } from "@/types/auth";

export function workspacePages(user: AuthUser) {
  const access = user.capabilities.module01;
  const pages = ["/dashboard", "/account-security"];
  if (access.view_organizations || access.create_organizations) pages.push("/organizations");
  if (access.view_hotels || access.create_hotels) pages.push("/hotels");
  if (access.view_departments) pages.push("/departments");
  if (access.view_outlets) pages.push("/outlets");
  if (access.view_tables) pages.push("/tables");
  if (access.view_qr_codes) pages.push("/qr-codes");
  if (access.view_customer_sessions) pages.push("/customer-sessions");
  if (access.view_menu) pages.push("/menu");
  if (access.view_platform_roles) pages.push("/roles");
  if (access.view_platform_permissions) pages.push("/permissions");
  if (access.view_service_requests) pages.push("/service-requests");
  if (
    user.workspace?.type === "platform" &&
    access.create_organizations
  ) {
    pages.push("/businesses");
  }

  return businessNavigationPages(user, pages);
}

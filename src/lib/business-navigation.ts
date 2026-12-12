import type { AuthUser } from "@/types/auth";

const modulePages: Record<string, string> = {
  "/departments": "departments",
  "/outlets": "outlets",
  "/tables": "tables",
  "/qr-codes": "qr_codes",
  "/customer-sessions": "customer_sessions",
  "/menu": "menu",
  "/service-requests": "service_requests",
  "/waiter-assignment": "waiter_assignment",
  "/waiter": "waiter_assignment",
  "/orders": "orders",
  "/kitchen": "kitchen",
  "/kitchen-display": "kitchen",
  "/bar": "bar",
  "/bar-display": "bar",
  "/notifications": "notifications",
  "/service-time": "service_time",
  "/billing": "billing",
  "/payments": "payments",
  "/cashier": "cashier",
  "/pos": "cashier",
  "/finance": "finance",
  "/inventory": "inventory",
  "/recipes": "recipes",
};

export function businessNavigationPages(
  user: AuthUser,
  original: string[],
): string[] {
  const workspace = user.workspace;

  if (!workspace) return original;

  if (workspace.type === "platform") {
    const allowed = new Set([
      "/dashboard",
      "/businesses",
      "/organizations",
      "/hotels",
      "/users",
      "/roles",
      "/permissions",
      "/account-security",
    ]);

    return original.filter((page) => allowed.has(page));
  }

  if (workspace.type !== "business") return original;

  const pages = original.filter(
    (page) =>
      ![
        "/businesses",
        "/roles",
        "/permissions",
      ].includes(page),
  );

  if (
    workspace.businesses.some((business) => business.id) &&
    user.capabilities.module01.create_hotels
  ) {
    pages.push("/business-profile");
  }

  // Multiple tenants retain the union of available modules.
  // Individual API requests still require backend authorization.
  const configured = workspace.businesses.filter(
    (business) => Array.isArray(business.enabled_modules),
  );

  if (
    configured.length === 0 ||
    configured.length !== workspace.businesses.length
  ) {
    return [...new Set(pages)];
  }

  const enabled = new Set(
    configured.flatMap(
      (business) => business.enabled_modules ?? [],
    ),
  );

  return [...new Set(pages)].filter((page) => {
    const moduleKey = modulePages[page];

    return !moduleKey || enabled.has(moduleKey);
  });
}

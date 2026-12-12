import {
  LayoutDashboard,
  Building2,
  Users,
  Network,
  ShieldCheck,
  Settings,
  Store,
  Armchair,
  QrCode,
  Smartphone,
  UtensilsCrossed,
  BellRing,
  UserRoundCheck,
  ClipboardList,
  ChefHat,
  Wine,
  Bell,
  Timer,
  Receipt,
  Wallet,
  Calculator,
  ChartNoAxesCombined,
  Boxes,
  BookOpen,
  FileChartColumn,
} from "lucide-react";

export const navigation = [
{
    label: "Overview",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "Business management",
    items: [
      { label: "Businesses", href: "/businesses", icon: Building2 },
      { label: "Business Profile", href: "/business-profile", icon: Settings },
    ],
  },

  {
    label: "Administration",
    items: [
      { label: "Organizations", href: "/organizations", icon: Network },
      { label: "Locations / Branches", href: "/hotels", icon: Building2 },
      { label: "Users & Access", href: "/users", icon: Users },
      { label: "Employees", href: "/employees", icon: Users },
      {
        label: "Departments",
        href: "/departments",
        icon: Network,
      },
      { label: "Roles", href: "/roles", icon: ShieldCheck },
      {
        label: "Permissions",
        href: "/permissions",
        icon: ShieldCheck,
      },
    ],
  },
  {
    label: "Business setup",
    items: [
      { label: "Outlets", href: "/outlets", icon: Store },
      { label: "Tables", href: "/tables", icon: Armchair },
      { label: "QR Codes", href: "/qr-codes", icon: QrCode },
      {
        label: "Customer Sessions",
        href: "/customer-sessions",
        icon: Smartphone,
      },
      {
        label: "Digital Menu",
        href: "/menu",
        icon: UtensilsCrossed,
      },
    ],
  },
  {
    label: "Operations",
    items: [
      {
        label: "Service Requests",
        href: "/service-requests",
        icon: BellRing,
      },
      {
        label: "Waiter Assignment",
        href: "/waiter-assignment",
        icon: UserRoundCheck,
      },
      {
        label: "Orders",
        href: "/orders",
        icon: ClipboardList,
      },
      {
        label: "Kitchen",
        href: "/kitchen",
        icon: ChefHat,
      },
      { label: "Bar", href: "/bar", icon: Wine },
      {
        label: "Notifications",
        href: "/notifications",
        icon: Bell,
      },
      {
        label: "Service Time",
        href: "/service-time",
        icon: Timer,
      },
    ],
  },
  {
    label: "Financial management",
    items: [
      { label: "Billing", href: "/billing", icon: Receipt },
      { label: "Payments", href: "/payments", icon: Wallet },
      {
        label: "Cash Register",
        href: "/cashier",
        icon: Calculator,
      },
      {
        label: "Finance",
        href: "/finance",
        icon: ChartNoAxesCombined,
      },
    ],
  },
  {
    label: "Inventory",
    items: [
      {
        label: "Inventory Products",
        href: "/inventory",
        icon: Boxes,
      },
      { label: "Recipes", href: "/recipes", icon: BookOpen },
    ],
  },
  {
    label: "System",
    items: [
      {
        label: "Account & Security",
        href: "/account-security",
        icon: ShieldCheck,
      },
      {
        label: "Reports",
        href: "/reports",
        icon: FileChartColumn,
      },
      {
        label: "Settings",
        href: "/settings",
        icon: Settings,
      },
    ],
  },
];

export function visibleNavigation(allowedPages: readonly string[]) {
  return navigation.map((group) => ({
    ...group,
    items: group.items.filter((item) => allowedPages.includes(item.href)),
  })).filter((group) => group.items.length > 0);
}

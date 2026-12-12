import { NextResponse, type NextRequest } from "next/server";
import { verifySession } from "@/lib/auth";
import { clearSession, noStore, SESSION_COOKIE } from "@/lib/server-api";


export function proxy(request: NextRequest) {
  const path = `/${request.nextUrl.pathname.split("/")[1]}`;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return NextResponse.redirect(new URL("/login", request.url), {
    headers: noStore,
  });

  // These routes verify the live session inside their own Suspense boundaries.
  if (["/businesses", "/business-profile", "/business-onboarding", "/dashboard", "/account-security", "/organizations", "/hotels", "/users", "/departments", "/outlets", "/tables", "/qr-codes", "/customer-sessions", "/menu", "/service-requests", "/roles", "/permissions", "/settings", "/change-password"].includes(path)) {
    return NextResponse.next({ headers: noStore });
  }
  return verifyLegacyRoute(request, token);
}

async function verifyLegacyRoute(request: NextRequest, token: string) {
  const session = await verifySession(token);
  const destination = !session.user ? "/login"
    : session.user.must_change_password ? "/change-password" : "/dashboard";
  const response = NextResponse.redirect(new URL(destination, request.url), { headers: noStore });
  if (session.status === 401 || session.status === 403) clearSession(request, response);
  return response;
}

export const config = {
  matcher: [
    "/businesses/:path*", "/business-profile/:path*", "/business-onboarding/:path*", "/dashboard/:path*", "/account-security/:path*", "/organizations/:path*", "/hotels/:path*", "/users/:path*", "/employees/:path*", "/departments/:path*",
    "/roles/:path*", "/permissions/:path*", "/outlets/:path*", "/tables/:path*",
    "/qr-codes/:path*", "/customer-sessions/:path*", "/menu/:path*", "/service-requests/:path*",
    "/waiter-assignment/:path*", "/orders/:path*", "/kitchen/:path*", "/bar/:path*",
    "/notifications/:path*", "/service-time/:path*", "/billing/:path*", "/payments/:path*",
    "/cashier/:path*", "/finance/:path*", "/inventory/:path*", "/recipes/:path*",
    "/reports/:path*", "/settings/:path*", "/waiter/:path*", "/bar-display/:path*",
    "/kitchen-display/:path*", "/pos/:path*", "/change-password/:path*",
  ],
};

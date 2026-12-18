import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE = "wedoura_session";

/** When the API is connected, signed-out visitors cannot open the vendor studio. */
export function proxy(request: NextRequest) {
  if (!process.env.API_URL?.trim()) return NextResponse.next();

  const path = request.nextUrl.pathname;
  if (!path.startsWith("/vendor-studio")) return NextResponse.next();

  const session = request.cookies.get(SESSION_COOKIE)?.value;
  if (session) return NextResponse.next();

  const login = new URL("/vendor/login", request.url);
  login.searchParams.set("next", `${path}${request.nextUrl.search}`);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/vendor-studio", "/vendor-studio/:path*"],
};

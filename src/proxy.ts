import { NextResponse, type NextRequest } from "next/server";

import { isLocale, defaultLocale } from "@/config/i18n";

const protectedPrefixes = ["/bookings", "/messages", "/provider", "/admin", "/profile", "/checkout"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const firstSegment = pathname.split("/")[1];
  if (isLocale(firstSegment)) {
    const rest = `/${pathname.split("/").slice(2).join("/")}`;
    if (protectedPrefixes.some((prefix) => rest === prefix || rest.startsWith(`${prefix}/`)) && !request.cookies.get("taski_session")?.value) {
      const login = new URL(`/${firstSegment}/login`, request.url);
      login.searchParams.set("callbackUrl", pathname + request.nextUrl.search);
      return NextResponse.redirect(login);
    }
    return NextResponse.next();
  }
  if (pathname.startsWith("/api") || pathname.includes(".")) return NextResponse.next();
  const preferred = request.headers.get("accept-language")?.split(",")[0]?.split("-")[0];
  const locale = preferred && isLocale(preferred) ? preferred : defaultLocale;
  return NextResponse.redirect(new URL(`/${locale}${pathname === "/" ? "" : pathname}`, request.url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
